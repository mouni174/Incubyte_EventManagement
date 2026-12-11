process.env.DATABASE_URL = 'file:./test.db';

const { prisma } = require('../src/config/prisma') as typeof import('../src/config/prisma');

describe('Prisma database', () => {
  beforeAll(async () => {
    await prisma.$connect();
  });

  beforeEach(async () => {
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();
  });

  afterAll(async () => {
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();
    await prisma.$disconnect();
  });

  it('creates, reads, updates, and deletes related users, events, and bookings', async () => {
    const user = await prisma.user.create({
      data: {
        name: 'Test User',
        email: 'test@example.com',
        password: '$2b$test-only-hash',
      },
    });
    const eventDate = new Date('2027-01-15T18:00:00.000Z');
    const event = await prisma.event.create({
      data: {
        eventCode: 'TEST-EVENT-001',
        name: 'Test Event',
        description: 'Database integration test',
        venue: 'Test Venue',
        category: 'Test',
        eventDate,
        price: 1299,
        totalSeats: 10,
        availableSeats: 10,
      },
    });
    const booking = await prisma.booking.create({
      data: {
        userId: user.id,
        eventId: event.id,
        quantity: 2,
        unitPriceSnapshot: event.price,
        totalPrice: 2598,
      },
    });

    await prisma.event.update({
      where: { id: event.id },
      data: { availableSeats: 8 },
    });
    await prisma.booking.update({
      where: { id: booking.id },
      data: { status: 'CANCELLED' },
    });

    const savedBooking = await prisma.booking.findUniqueOrThrow({
      where: { id: booking.id },
      include: { user: true, event: true },
    });

    expect(savedBooking.user.email).toBe('test@example.com');
    expect(savedBooking.user.password).toBe('$2b$test-only-hash');
    expect(savedBooking.user.role).toBe('USER');
    expect(savedBooking.event.availableSeats).toBe(8);
    expect(savedBooking.event.eventDate.toISOString()).toBe(eventDate.toISOString());
    expect(savedBooking.unitPriceSnapshot).toBe(1299);
    expect(savedBooking.totalPrice).toBe(2598);
    expect(savedBooking.status).toBe('CANCELLED');

    await prisma.booking.delete({ where: { id: booking.id } });
    await prisma.event.delete({ where: { id: event.id } });
    await prisma.user.delete({ where: { id: user.id } });

    await expect(
      prisma.booking.findUnique({ where: { id: booking.id } }),
    ).resolves.toBeNull();
  });

  it('enforces unique user emails and event codes', async () => {
    await prisma.user.create({
      data: {
        name: 'First User',
        email: 'unique@example.com',
        password: '$2b$test-only-hash',
      },
    });
    await prisma.event.create({
      data: {
        eventCode: 'UNIQUE-EVENT',
        name: 'Unique Event',
        description: 'Database integration test',
        venue: 'Test Venue',
        category: 'Test',
        eventDate: new Date('2027-01-15T18:00:00.000Z'),
        price: 1,
        totalSeats: 1,
        availableSeats: 1,
      },
    });

    await expect(
      prisma.user.create({
        data: {
          name: 'Duplicate User',
          email: 'unique@example.com',
          password: '$2b$test-only-hash',
        },
      }),
    ).rejects.toMatchObject({ code: 'P2002' });

    await expect(
      prisma.event.create({
        data: {
          eventCode: 'UNIQUE-EVENT',
          name: 'Duplicate Event',
          description: 'Database integration test',
          venue: 'Test Venue',
          category: 'Test',
          eventDate: new Date('2027-01-15T18:00:00.000Z'),
          price: 1,
          totalSeats: 1,
          availableSeats: 1,
        },
      }),
    ).rejects.toMatchObject({ code: 'P2002' });
  });

  it('rejects events with zero total seats', async () => {
    await expect(
      prisma.event.create({
        data: {
          eventCode: 'ZERO-SEAT-EVENT',
          name: 'Zero Seat Event',
          description: 'Database constraint test',
          venue: 'Test Venue',
          category: 'Test',
          eventDate: new Date('2027-01-15T18:00:00.000Z'),
          price: 1,
          totalSeats: 0,
          availableSeats: 0,
        },
      }),
    ).rejects.toThrow('CHECK constraint failed');

    await expect(
      prisma.event.findUnique({
        where: { eventCode: 'ZERO-SEAT-EVENT' },
      }),
    ).resolves.toBeNull();
  });

  it('enforces the supported role and booking status values', async () => {
    const user = await prisma.user.create({
      data: {
        name: 'Invalid Role',
        email: 'invalid-role@example.com',
        password: '$2b$test-only-hash',
      },
    });
    const event = await prisma.event.create({
      data: {
        eventCode: 'INVALID-STATUS-EVENT',
        name: 'Invalid Status Event',
        description: 'Database integration test',
        venue: 'Test Venue',
        category: 'Test',
        eventDate: new Date('2027-01-15T18:00:00.000Z'),
        price: 1,
        totalSeats: 1,
        availableSeats: 1,
      },
    });

    await expect(
      prisma.user.create({
        data: {
          name: 'Invalid Role',
          email: 'another-invalid-role@example.com',
          password: '$2b$test-only-hash',
          role: 'SUPERUSER',
        },
      }),
    ).rejects.toThrow('CHECK constraint failed');

    await expect(
      prisma.booking.create({
        data: {
          userId: user.id,
          eventId: event.id,
          quantity: 1,
          unitPriceSnapshot: 1,
          totalPrice: 1,
          status: 'PENDING',
        },
      }),
    ).rejects.toThrow('CHECK constraint failed');

    await expect(
      prisma.booking.create({
        data: {
          userId: user.id,
          eventId: event.id,
          quantity: 0,
          unitPriceSnapshot: 1,
          totalPrice: 0,
        },
      }),
    ).rejects.toThrow('CHECK constraint failed');

    await expect(
      prisma.event.update({
        where: { id: event.id },
        data: { availableSeats: 2 },
      }),
    ).rejects.toThrow('CHECK constraint failed');
  });
});
