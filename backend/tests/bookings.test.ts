process.env.DATABASE_URL = 'file:./bookings-test.db';
process.env.JWT_SECRET = 'test-bookings-secret-with-at-least-32-characters';

import request from 'supertest';
import type { Prisma } from '@prisma/client';

const { default: app } = require('../src/app') as typeof import('../src/app');
const { prisma } = require('../src/config/prisma') as typeof import('../src/config/prisma');
const jwt = require('jsonwebtoken') as typeof import('jsonwebtoken');

const makeToken = (userId: string, role: 'USER' | 'ADMIN' = 'USER') =>
  jwt.sign(
    { role },
    process.env.JWT_SECRET as string,
    { subject: userId, expiresIn: '1h', algorithm: 'HS256' },
  );

const futureDate = () => new Date(Date.now() + 24 * 60 * 60 * 1000);

let sequence = 0;

async function createUser(role: 'USER' | 'ADMIN' = 'USER') {
  sequence += 1;
  return prisma.user.create({
    data: {
      name: 'Booking Test User',
      email: `booking-test-${sequence}@example.com`,
      password: '$2b$test-only-hash',
      role,
    },
  });
}

async function createEvent(overrides: Partial<Prisma.EventCreateInput> = {}) {
  sequence += 1;
  return prisma.event.create({
    data: {
      eventCode: `BOOKING-TEST-${sequence}`,
      name: 'Booking Test Event',
      description: 'Booking API test',
      venue: 'Test Venue',
      category: 'Test',
      eventDate: futureDate(),
      price: 1250,
      totalSeats: 10,
      availableSeats: 10,
      ...overrides,
    },
  });
}

describe('Booking and cancellation API', () => {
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

  it('creates a confirmed booking, snapshots the integer price, and reduces available seats', async () => {
    const user = await createUser();
    const event = await createEvent({ totalSeats: 10, availableSeats: 10, price: 1250 });

    const response = await request(app)
      .post(`/api/events/${event.id}/bookings`)
      .set('Authorization', `Bearer ${makeToken(user.id)}`)
      .send({ quantity: 3 });

    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({
      userId: user.id,
      eventId: event.id,
      quantity: 3,
      unitPriceSnapshot: 1250,
      totalPrice: 3750,
      status: 'CONFIRMED',
      event: {
        id: event.id,
        eventCode: event.eventCode,
        price: 1250,
        totalSeats: 10,
        availableSeats: 7,
      },
    });
    expect(Number.isNaN(Date.parse(response.body.bookedAt))).toBe(false);
    expect(response.body.event).not.toHaveProperty('bookings');
    expect(response.body).not.toHaveProperty('user');
    await expect(
      prisma.event.findUniqueOrThrow({ where: { id: event.id } }),
    ).resolves.toMatchObject({ availableSeats: 7 });
  });

  it('supports assessment booking, booking-list, and cancellation aliases', async () => {
    const user = await createUser();
    const event = await createEvent({ totalSeats: 10, availableSeats: 10, price: 1250 });
    const token = makeToken(user.id);

    const booking = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${token}`)
      .send({ tickets: 2 });
    const bookings = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${token}`);
    const cancellation = await request(app)
      .post(`/api/bookings/${booking.body.id}/cancel`)
      .set('Authorization', `Bearer ${token}`);

    expect(booking.status).toBe(201);
    expect(booking.body).toMatchObject({
      userId: user.id,
      eventId: event.id,
      quantity: 2,
      unitPriceSnapshot: 1250,
      totalPrice: 2500,
      status: 'CONFIRMED',
    });
    expect(bookings.status).toBe(200);
    expect(bookings.body.map((item: { id: string }) => item.id)).toEqual([booking.body.id]);
    expect(cancellation.status).toBe(200);
    expect(cancellation.body).toMatchObject({
      id: booking.body.id,
      status: 'CANCELLED',
      event: { availableSeats: 10 },
    });
  });

  it('requires authentication for booking, booking-list, and cancellation endpoints', async () => {
    const event = await createEvent();

    expect(
      (await request(app).post(`/api/events/${event.id}/bookings`).send({ quantity: 1 })).status,
    ).toBe(401);
    expect((await request(app).get('/api/bookings/my')).status).toBe(401);
    expect((await request(app).delete('/api/bookings/unknown-booking')).status).toBe(401);
  });

  it('rejects missing, non-integer, zero, negative, and string quantities', async () => {
    const user = await createUser();
    const event = await createEvent();
    const invalidQuantities: unknown[] = [undefined, 1.5, 0, -2, '2'];

    for (const quantity of invalidQuantities) {
      const response = await request(app)
        .post(`/api/events/${event.id}/bookings`)
        .set('Authorization', `Bearer ${makeToken(user.id)}`)
        .send(quantity === undefined ? {} : { quantity });
      expect(response.status).toBe(400);
    }

    await expect(
      prisma.event.findUniqueOrThrow({ where: { id: event.id } }),
    ).resolves.toMatchObject({ availableSeats: 10 });
    await expect(prisma.booking.count()).resolves.toBe(0);
  });

  it('rejects insufficient seats without creating a booking', async () => {
    const user = await createUser();
    const event = await createEvent({ totalSeats: 5, availableSeats: 1 });

    const response = await request(app)
      .post(`/api/events/${event.id}/bookings`)
      .set('Authorization', `Bearer ${makeToken(user.id)}`)
      .send({ quantity: 2 });

    expect(response.status).toBe(409);
    await expect(prisma.booking.count()).resolves.toBe(0);
    await expect(
      prisma.event.findUniqueOrThrow({ where: { id: event.id } }),
    ).resolves.toMatchObject({ availableSeats: 1 });
  });

  it('rejects events that have already started', async () => {
    const user = await createUser();
    const event = await createEvent({ eventDate: new Date(Date.now() - 1000) });

    const response = await request(app)
      .post(`/api/events/${event.id}/bookings`)
      .set('Authorization', `Bearer ${makeToken(user.id)}`)
      .send({ quantity: 1 });

    expect(response.status).toBe(409);
    await expect(prisma.booking.count()).resolves.toBe(0);
    await expect(
      prisma.event.findUniqueOrThrow({ where: { id: event.id } }),
    ).resolves.toMatchObject({ availableSeats: 10 });
  });

  it('returns 404 for a nonexistent event', async () => {
    const user = await createUser();

    const response = await request(app)
      .post('/api/events/missing-event-id/bookings')
      .set('Authorization', `Bearer ${makeToken(user.id)}`)
      .send({ quantity: 1 });

    expect(response.status).toBe(404);
  });

  it('rolls back seat reduction if booking creation fails', async () => {
    const event = await createEvent({ availableSeats: 4, totalSeats: 4 });

    const response = await request(app)
      .post(`/api/events/${event.id}/bookings`)
      .set('Authorization', `Bearer ${makeToken('missing-user-id')}`)
      .send({ quantity: 2 });

    expect(response.status).toBe(401);
    await expect(prisma.booking.count()).resolves.toBe(0);
    await expect(
      prisma.event.findUniqueOrThrow({ where: { id: event.id } }),
    ).resolves.toMatchObject({ availableSeats: 4 });
  });

  it('lists only the current user bookings with event details and preserves price snapshots', async () => {
    const firstUser = await createUser();
    const secondUser = await createUser();
    const firstEvent = await createEvent({ price: 1400 });
    const secondEvent = await createEvent({ price: 900 });

    const firstBooking = await request(app)
      .post(`/api/events/${firstEvent.id}/bookings`)
      .set('Authorization', `Bearer ${makeToken(firstUser.id)}`)
      .send({ quantity: 2 });
    await request(app)
      .post(`/api/events/${secondEvent.id}/bookings`)
      .set('Authorization', `Bearer ${makeToken(secondUser.id)}`)
      .send({ quantity: 1 });
    await prisma.event.update({
      where: { id: firstEvent.id },
      data: { price: 3000 },
    });

    const response = await request(app)
      .get('/api/bookings/my')
      .set('Authorization', `Bearer ${makeToken(firstUser.id)}`);

    expect(firstBooking.status).toBe(201);
    expect(response.status).toBe(200);
    expect(response.body).toHaveLength(1);
    expect(response.body[0]).toMatchObject({
      id: firstBooking.body.id,
      userId: firstUser.id,
      quantity: 2,
      unitPriceSnapshot: 1400,
      totalPrice: 2800,
      status: 'CONFIRMED',
      event: {
        id: firstEvent.id,
        name: firstEvent.name,
        price: 3000,
      },
    });
    expect(response.body[0].bookedAt).toEqual(expect.any(String));
    expect(response.body[0].event).not.toHaveProperty('bookings');
    expect(response.body[0].event).not.toHaveProperty('password');
  });

  it('cancels the owner booking and restores its seats', async () => {
    const user = await createUser();
    const event = await createEvent({ availableSeats: 7 });
    const created = await request(app)
      .post(`/api/events/${event.id}/bookings`)
      .set('Authorization', `Bearer ${makeToken(user.id)}`)
      .send({ quantity: 3 });

    const response = await request(app)
      .delete(`/api/bookings/${created.body.id}`)
      .set('Authorization', `Bearer ${makeToken(user.id)}`);

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      id: created.body.id,
      status: 'CANCELLED',
      quantity: 3,
      event: { availableSeats: 7 },
    });
    await expect(
      prisma.event.findUniqueOrThrow({ where: { id: event.id } }),
    ).resolves.toMatchObject({ availableSeats: 7 });
  });

  it('does not allow another user, including an admin, to cancel a booking', async () => {
    const owner = await createUser();
    const otherUser = await createUser();
    const admin = await createUser('ADMIN');
    const event = await createEvent({ availableSeats: 8 });
    const created = await request(app)
      .post(`/api/events/${event.id}/bookings`)
      .set('Authorization', `Bearer ${makeToken(owner.id)}`)
      .send({ quantity: 2 });

    const nonOwner = await request(app)
      .delete(`/api/bookings/${created.body.id}`)
      .set('Authorization', `Bearer ${makeToken(otherUser.id)}`);
    const adminNonOwner = await request(app)
      .delete(`/api/bookings/${created.body.id}`)
      .set('Authorization', `Bearer ${makeToken(admin.id, 'ADMIN')}`);

    expect(nonOwner.status).toBe(403);
    expect(adminNonOwner.status).toBe(403);
    await expect(
      prisma.booking.findUniqueOrThrow({ where: { id: created.body.id } }),
    ).resolves.toMatchObject({ status: 'CONFIRMED' });
    await expect(
      prisma.event.findUniqueOrThrow({ where: { id: event.id } }),
    ).resolves.toMatchObject({ availableSeats: 6 });
  });

  it('rejects cancellation after the event starts without restoring seats', async () => {
    const user = await createUser();
    const event = await createEvent({ availableSeats: 8 });
    const created = await request(app)
      .post(`/api/events/${event.id}/bookings`)
      .set('Authorization', `Bearer ${makeToken(user.id)}`)
      .send({ quantity: 2 });
    await prisma.event.update({
      where: { id: event.id },
      data: { eventDate: new Date(Date.now() - 1000) },
    });

    const response = await request(app)
      .delete(`/api/bookings/${created.body.id}`)
      .set('Authorization', `Bearer ${makeToken(user.id)}`);

    expect(response.status).toBe(409);
    await expect(
      prisma.booking.findUniqueOrThrow({ where: { id: created.body.id } }),
    ).resolves.toMatchObject({ status: 'CONFIRMED' });
    await expect(
      prisma.event.findUniqueOrThrow({ where: { id: event.id } }),
    ).resolves.toMatchObject({ availableSeats: 6 });
  });

  it('rejects duplicate cancellation without restoring seats twice', async () => {
    const user = await createUser();
    const event = await createEvent({ availableSeats: 8 });
    const created = await request(app)
      .post(`/api/events/${event.id}/bookings`)
      .set('Authorization', `Bearer ${makeToken(user.id)}`)
      .send({ quantity: 2 });

    const firstCancel = await request(app)
      .delete(`/api/bookings/${created.body.id}`)
      .set('Authorization', `Bearer ${makeToken(user.id)}`);
    const secondCancel = await request(app)
      .delete(`/api/bookings/${created.body.id}`)
      .set('Authorization', `Bearer ${makeToken(user.id)}`);

    expect(firstCancel.status).toBe(200);
    expect(secondCancel.status).toBe(409);
    await expect(
      prisma.event.findUniqueOrThrow({ where: { id: event.id } }),
    ).resolves.toMatchObject({ availableSeats: 8 });
  });

  it('does not oversell when authenticated booking requests race', async () => {
    const user = await createUser();
    const event = await createEvent({ totalSeats: 5, availableSeats: 5 });
    const token = makeToken(user.id);
    const path = `/api/events/${event.id}/bookings`;

    const responses = await Promise.all([
      request(app).post(path).set('Authorization', `Bearer ${token}`).send({ quantity: 4 }),
      request(app).post(path).set('Authorization', `Bearer ${token}`).send({ quantity: 4 }),
    ]);

    expect(responses.map((response) => response.status).sort()).toEqual([201, 409]);
    const savedEvent = await prisma.event.findUniqueOrThrow({ where: { id: event.id } });
    const bookings = await prisma.booking.findMany({ where: { eventId: event.id } });
    expect(bookings.reduce((seats, booking) => seats + booking.quantity, 0)).toBe(4);
    expect(savedEvent.availableSeats).toBe(1);
  });

  it('restores seats only once when cancellation requests race', async () => {
    const user = await createUser();
    const event = await createEvent({ totalSeats: 10, availableSeats: 6 });
    const created = await request(app)
      .post(`/api/events/${event.id}/bookings`)
      .set('Authorization', `Bearer ${makeToken(user.id)}`)
      .send({ quantity: 4 });
    const path = `/api/bookings/${created.body.id}`;
    const token = makeToken(user.id);

    const responses = await Promise.all([
      request(app).delete(path).set('Authorization', `Bearer ${token}`),
      request(app).delete(path).set('Authorization', `Bearer ${token}`),
    ]);

    expect(responses.map((response) => response.status).sort()).toEqual([200, 409]);
    await expect(
      prisma.event.findUniqueOrThrow({ where: { id: event.id } }),
    ).resolves.toMatchObject({ availableSeats: 6 });
    await expect(
      prisma.booking.findUniqueOrThrow({ where: { id: created.body.id } }),
    ).resolves.toMatchObject({ status: 'CANCELLED' });
  });
});
