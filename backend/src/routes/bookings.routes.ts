import { Prisma } from '@prisma/client';
import { Router, type Response } from 'express';
import { z } from 'zod';
import { prisma, prismaErrorCode, runWithConflictRetry } from '../config/prisma';
import { authenticateToken } from '../middleware/auth.middleware';

const router = Router();
const MAX_SQLITE_INTEGER = 2_147_483_647;
const quantitySchema = z.union([
  z.object({
    quantity: z.number().int().min(1).max(MAX_SQLITE_INTEGER),
  }).strict(),
  z.object({
    tickets: z.number().int().min(1).max(MAX_SQLITE_INTEGER),
  }).strict(),
]).transform((value) => ({
  quantity: 'quantity' in value ? value.quantity : value.tickets,
}));

const eventDetailsSelect = {
  id: true,
  eventCode: true,
  name: true,
  description: true,
  venue: true,
  category: true,
  eventDate: true,
  price: true,
  totalSeats: true,
  availableSeats: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.EventSelect;

function invalidQuantity(res: Response) {
  return res.status(400).json({
    status: 'error',
    message: 'Quantity must be a positive integer',
  });
}

function bookingNotFound(res: Response) {
  return res.status(404).json({
    status: 'error',
    message: 'Booking not found',
  });
}

async function createBooking(
  req: import('express').Request<{ id: string }>,
  res: Response,
  next: import('express').NextFunction,
) {
  const parsed = quantitySchema.safeParse(req.body);

  if (!parsed.success) {
    return invalidQuantity(res);
  }

  if (!req.auth) {
    return res.status(401).json({
      status: 'error',
      message: 'Authentication required',
    });
  }

  const { quantity } = parsed.data;
  const userId = req.auth.userId;
  let result;

  try {
    result = await runWithConflictRetry(() =>
      prisma.$transaction(
        async (transaction) => {
          const now = new Date();
          const seatsReserved = await transaction.event.updateMany({
            where: {
              id: req.params.id,
              eventDate: { gt: now },
              availableSeats: { gte: quantity },
              price: { lte: Math.floor(MAX_SQLITE_INTEGER / quantity) },
            },
            data: {
              availableSeats: { decrement: quantity },
            },
          });

          if (seatsReserved.count === 0) {
            const event = await transaction.event.findUnique({
              where: { id: req.params.id },
              select: {
                eventDate: true,
                availableSeats: true,
                price: true,
              },
            });

            if (!event) {
              return { kind: 'not-found' as const };
            }

            if (event.eventDate <= now) {
              return { kind: 'started' as const };
            }

            if (event.availableSeats < quantity) {
              return { kind: 'insufficient-seats' as const };
            }

            return { kind: 'price-out-of-range' as const };
          }

          const event = await transaction.event.findUniqueOrThrow({
            where: { id: req.params.id },
            select: { price: true },
          });
          const booking = await transaction.booking.create({
            data: {
              userId,
              eventId: req.params.id,
              quantity,
              unitPriceSnapshot: event.price,
              totalPrice: event.price * quantity,
              bookedAt: now,
              status: 'CONFIRMED',
            },
            include: {
              event: { select: eventDetailsSelect },
            },
          });

          return { kind: 'created' as const, booking };
        },
        { maxWait: 10000, timeout: 10000 },
      ),
    );
  } catch (error) {
    if (prismaErrorCode(error) === 'P2003') {
      return res.status(401).json({
        status: 'error',
        message: 'Authentication required',
      });
    }

    if (prismaErrorCode(error) === 'P2034') {
      return res.status(409).json({
        status: 'error',
        message: 'Concurrent update conflict, please retry',
      });
    }

    return next(error);
  }

  if (result.kind === 'not-found') {
    return res.status(404).json({
      status: 'error',
      message: 'Event not found',
    });
  }

  if (result.kind === 'started') {
    return res.status(409).json({
      status: 'error',
      message: 'Event has already started',
    });
  }

  if (result.kind === 'insufficient-seats') {
    return res.status(409).json({
      status: 'error',
      message: 'Not enough available seats',
    });
  }

  if (result.kind === 'price-out-of-range') {
    return res.status(400).json({
      status: 'error',
      message: 'Booking total exceeds the supported integer amount',
    });
  }

  return res.status(201).json(result.booking);
}

router.post('/events/:id/bookings', authenticateToken, createBooking);
router.post('/events/:id/book', authenticateToken, createBooking);

async function listMyBookings(req: import('express').Request, res: Response) {
  if (!req.auth) {
    return res.status(401).json({
      status: 'error',
      message: 'Authentication required',
    });
  }

  const bookings = await prisma.booking.findMany({
    where: { userId: req.auth.userId },
    include: {
      event: { select: eventDetailsSelect },
    },
    orderBy: { bookedAt: 'desc' },
  });

  return res.status(200).json(bookings);
}

router.get('/bookings/my', authenticateToken, listMyBookings);
router.get('/bookings/me', authenticateToken, listMyBookings);

async function cancelBooking(
  req: import('express').Request<{ id: string }>,
  res: Response,
  next: import('express').NextFunction,
) {
  if (!req.auth) {
    return res.status(401).json({
      status: 'error',
      message: 'Authentication required',
    });
  }

  const userId = req.auth.userId;
  const now = new Date();
  let result;

  try {
    result = await runWithConflictRetry(() =>
      prisma.$transaction(
        async (transaction) => {
          const cancellation = await transaction.booking.updateMany({
            where: {
              id: req.params.id,
              userId,
              status: 'CONFIRMED',
              event: {
                is: {
                  eventDate: { gt: now },
                },
              },
            },
            data: { status: 'CANCELLED' },
          });

          if (cancellation.count === 0) {
            const booking = await transaction.booking.findUnique({
              where: { id: req.params.id },
              select: {
                userId: true,
                status: true,
                event: { select: { eventDate: true } },
              },
            });

            if (!booking) {
              return { kind: 'not-found' as const };
            }

            if (booking.userId !== userId) {
              return { kind: 'not-owner' as const };
            }

            if (booking.status === 'CANCELLED') {
              return { kind: 'already-cancelled' as const };
            }

            if (booking.event.eventDate <= now) {
              return { kind: 'started' as const };
            }

            return { kind: 'not-cancellable' as const };
          }

          const booking = await transaction.booking.findUniqueOrThrow({
            where: { id: req.params.id },
            select: {
              eventId: true,
              quantity: true,
            },
          });

          await transaction.event.update({
            where: { id: booking.eventId },
            data: {
              availableSeats: { increment: booking.quantity },
            },
          });

          const updatedBooking = await transaction.booking.findUniqueOrThrow({
            where: { id: req.params.id },
            include: {
              event: { select: eventDetailsSelect },
            },
          });

          return { kind: 'cancelled' as const, booking: updatedBooking };
        },
        { maxWait: 10000, timeout: 10000 },
      ),
    );
  } catch (error) {
    if (prismaErrorCode(error) === 'P2034') {
      return res.status(409).json({
        status: 'error',
        message: 'Concurrent update conflict, please retry',
      });
    }

    return next(error);
  }

  if (result.kind === 'not-found') {
    return bookingNotFound(res);
  }

  if (result.kind === 'not-owner') {
    return res.status(403).json({
      status: 'error',
      message: 'You cannot cancel another user booking',
    });
  }

  if (result.kind === 'started') {
    return res.status(409).json({
      status: 'error',
      message: 'Event has already started',
    });
  }

  if (result.kind === 'already-cancelled' || result.kind === 'not-cancellable') {
    return res.status(409).json({
      status: 'error',
      message: 'Booking cannot be cancelled',
    });
  }

  return res.status(200).json(result.booking);
}

router.delete('/bookings/:id', authenticateToken, cancelBooking);
router.post('/bookings/:id/cancel', authenticateToken, cancelBooking);

export default router;
