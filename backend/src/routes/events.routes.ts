import { Prisma } from '@prisma/client';
import { Router, type Response } from 'express';
import { z } from 'zod';
import {
  isPostgresDatabaseUrl,
  prisma,
  prismaErrorCode,
  runWithConflictRetry,
} from '../config/prisma';
import { authenticateToken, requireAdmin } from '../middleware/auth.middleware';

const router = Router();
const MAX_SQLITE_INTEGER = 2_147_483_647;
const nonNegativeInteger = z.number().int().min(0).max(MAX_SQLITE_INTEGER);
const positiveInteger = z.number().int().min(1).max(MAX_SQLITE_INTEGER);
const futureDate = z
  .iso
  .datetime({ offset: true })
  .transform((value) => new Date(value))
  .refine((value) => value.getTime() > Date.now());
const dateFilter = z.union([z.iso.date(), z.iso.datetime({ offset: true })]);
const priceQuery = z
  .string()
  .regex(/^\d+$/)
  .transform(Number)
  .pipe(nonNegativeInteger);

const createEventSchema = z.object({
  eventCode: z.string().trim().min(1).max(100),
  name: z.string().trim().min(1).max(150),
  description: z.string().trim().min(1).max(5000),
  venue: z.string().trim().min(1).max(200),
  category: z.string().trim().min(1).max(100),
  eventDate: futureDate,
  price: nonNegativeInteger,
  totalSeats: positiveInteger,
});

const updateEventSchema = z
  .object({
    eventCode: z.string().trim().min(1).max(100).optional(),
    name: z.string().trim().min(1).max(150).optional(),
    description: z.string().trim().min(1).max(5000).optional(),
    venue: z.string().trim().min(1).max(200).optional(),
    category: z.string().trim().min(1).max(100).optional(),
    eventDate: futureDate.optional(),
    price: nonNegativeInteger.optional(),
    totalSeats: positiveInteger.optional(),
    availableSeats: nonNegativeInteger.optional(),
  })
  .strict()
  .refine((updates) => Object.keys(updates).length > 0);

const addSeatsSchema = z.union([
  z.object({ quantity: positiveInteger }).strict(),
  z.object({ seats: positiveInteger }).strict(),
]).transform((value) => ({
  quantity: 'quantity' in value ? value.quantity : value.seats,
}));

const listEventsQuerySchema = z
  .object({
    search: z.string().trim().min(1).max(100).optional(),
    dateFrom: dateFilter.optional(),
    dateTo: dateFilter.optional(),
    minPrice: priceQuery.optional(),
    maxPrice: priceQuery.optional(),
  })
  .strict()
  .refine(
    ({ dateFrom, dateTo }) =>
      !dateFrom || !dateTo || toDateBound(dateFrom, false) <= toDateBound(dateTo, true),
  )
  .refine(
    ({ minPrice, maxPrice }) =>
      minPrice === undefined || maxPrice === undefined || minPrice <= maxPrice,
  );

function toDateBound(value: string, endOfDay: boolean): Date {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return new Date(`${value}T${endOfDay ? '23:59:59.999' : '00:00:00.000'}Z`);
  }

  return new Date(value);
}

function invalidRequest(res: Response) {
  return res.status(400).json({
    status: 'error',
    message: 'Invalid request',
  });
}

function eventNotFound(res: Response) {
  return res.status(404).json({
    status: 'error',
    message: 'Event not found',
  });
}

function duplicateEventCode(res: Response) {
  return res.status(409).json({
    status: 'error',
    message: 'Event code is already in use',
  });
}

function containsFilter(search: string): Prisma.StringFilter<'Event'> {
  if (isPostgresDatabaseUrl()) {
    return {
      contains: search,
      mode: 'insensitive',
    } as unknown as Prisma.StringFilter<'Event'>;
  }

  return { contains: search };
}

router.post('/', authenticateToken, requireAdmin, async (req, res, next) => {
  const parsed = createEventSchema.safeParse(req.body);

  if (!parsed.success) {
    return invalidRequest(res);
  }

  const existing = await prisma.event.findUnique({
    where: { eventCode: parsed.data.eventCode },
    select: { id: true },
  });

  if (existing) {
    return duplicateEventCode(res);
  }

  try {
    const event = await prisma.event.create({
      data: {
        ...parsed.data,
        availableSeats: parsed.data.totalSeats,
      },
    });

    return res.status(201).json(event);
  } catch (error) {
    if (prismaErrorCode(error) === 'P2002') {
      return duplicateEventCode(res);
    }

    return next(error);
  }
});

async function listEvents(req: import('express').Request, res: Response) {
  const parsed = listEventsQuerySchema.safeParse(req.query);

  if (!parsed.success) {
    return invalidRequest(res);
  }

  const query = parsed.data;
  const now = new Date();
  const requestedStart = query.dateFrom ? toDateBound(query.dateFrom, false) : now;
  const eventDateFilter: { gte: Date; lte?: Date } = {
    gte: requestedStart > now ? requestedStart : now,
  };

  if (query.dateTo) {
    eventDateFilter.lte = toDateBound(query.dateTo, true);
  }

  const where: Prisma.EventWhereInput = {
    eventDate: eventDateFilter,
  };

  if (query.minPrice !== undefined || query.maxPrice !== undefined) {
    where.price = {
      ...(query.minPrice !== undefined ? { gte: query.minPrice } : {}),
      ...(query.maxPrice !== undefined ? { lte: query.maxPrice } : {}),
    };
  }

  if (query.search) {
    const searchFilter = containsFilter(query.search);
    where.OR = [
      { name: searchFilter },
      { venue: searchFilter },
      { category: searchFilter },
    ];
  }

  const events = await prisma.event.findMany({
    where,
    orderBy: { eventDate: 'asc' },
  });

  return res.status(200).json(events);
}

router.get('/search', listEvents);
router.get('/', listEvents);

router.get('/:id', async (req, res) => {
  const event = await prisma.event.findUnique({
    where: { id: req.params.id },
  });

  if (!event) {
    return eventNotFound(res);
  }

  return res.status(200).json(event);
});

async function addSeats(
  req: import('express').Request<{ id: string }>,
  res: Response,
) {
  const parsed = addSeatsSchema.safeParse(req.body);

  if (!parsed.success) {
    return invalidRequest(res);
  }

  const { quantity } = parsed.data;
  const updated = await prisma.event.updateMany({
    where: {
      id: req.params.id,
      totalSeats: { lte: MAX_SQLITE_INTEGER - quantity },
      availableSeats: { lte: MAX_SQLITE_INTEGER - quantity },
    },
    data: {
      totalSeats: { increment: quantity },
      availableSeats: { increment: quantity },
    },
  });

  if (updated.count === 0) {
    const event = await prisma.event.findUnique({
      where: { id: req.params.id },
      select: { id: true },
    });

    return event ? invalidRequest(res) : eventNotFound(res);
  }

  const event = await prisma.event.findUnique({
    where: { id: req.params.id },
  });

  if (!event) {
    return eventNotFound(res);
  }

  return res.status(200).json(event);
}

router.post('/:id/seats', authenticateToken, requireAdmin, addSeats);
router.post('/:id/add-seats', authenticateToken, requireAdmin, addSeats);

router.put('/:id', authenticateToken, requireAdmin, async (req, res, next) => {
  const parsed = updateEventSchema.safeParse(req.body);

  if (!parsed.success) {
    return invalidRequest(res);
  }

  const existing = await prisma.event.findUnique({
    where: { id: req.params.id },
  });

  if (!existing) {
    return eventNotFound(res);
  }

  if (parsed.data.eventCode) {
    const duplicate = await prisma.event.findFirst({
      where: {
        eventCode: parsed.data.eventCode,
        id: { not: existing.id },
      },
      select: { id: true },
    });

    if (duplicate) {
      return duplicateEventCode(res);
    }
  }

  try {
    const event = await runWithConflictRetry(() =>
      prisma.$transaction(
        async (transaction) => {
          const current = await transaction.event.findUnique({
            where: { id: existing.id },
          });

          if (!current) {
            return null;
          }

          const totalSeats = parsed.data.totalSeats ?? current.totalSeats;
          const availableSeats = parsed.data.availableSeats ?? current.availableSeats;
          const confirmedBookings = await transaction.booking.aggregate({
            where: {
              eventId: current.id,
              status: 'CONFIRMED',
            },
            _sum: { quantity: true },
          });
          const bookedSeats = confirmedBookings._sum.quantity ?? 0;

          if (
            availableSeats < 0 ||
            availableSeats > totalSeats ||
            totalSeats - availableSeats < bookedSeats
          ) {
            return undefined;
          }

          return transaction.event.update({
            where: { id: current.id },
            data: parsed.data,
          });
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      ),
    );

    if (event === null) {
      return eventNotFound(res);
    }

    if (event === undefined) {
      return invalidRequest(res);
    }

    return res.status(200).json(event);
  } catch (error) {
    if (prismaErrorCode(error) === 'P2002') {
      return duplicateEventCode(res);
    }

    if (prismaErrorCode(error) === 'P2025') {
      return eventNotFound(res);
    }

    if (prismaErrorCode(error) === 'P2034') {
      return res.status(409).json({
        status: 'error',
        message: 'Concurrent update conflict, please retry',
      });
    }

    return next(error);
  }
});

router.delete('/:id', authenticateToken, requireAdmin, async (req, res, next) => {
  const event = await prisma.event.findUnique({
    where: { id: req.params.id },
    select: { id: true },
  });

  if (!event) {
    return eventNotFound(res);
  }

  const bookingCount = await prisma.booking.count({
    where: { eventId: event.id },
  });

  if (bookingCount > 0) {
    return res.status(409).json({
      status: 'error',
      message: 'Event has booking history and cannot be deleted',
    });
  }

  try {
    await prisma.event.delete({
      where: { id: event.id },
    });

    return res.status(204).send();
  } catch (error) {
    if (prismaErrorCode(error) === 'P2003') {
      return res.status(409).json({
        status: 'error',
        message: 'Event has booking history and cannot be deleted',
      });
    }

    if (prismaErrorCode(error) === 'P2025') {
      return eventNotFound(res);
    }

    return next(error);
  }
});

export default router;
