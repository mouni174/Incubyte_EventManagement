process.env.DATABASE_URL = 'file:./events-test.db';
process.env.JWT_SECRET = 'test-events-secret-with-at-least-32-characters';

import request from 'supertest';
import type { Prisma } from '@prisma/client';

const { default: app } = require('../src/app') as typeof import('../src/app');
const { prisma } = require('../src/config/prisma') as typeof import('../src/config/prisma');
const jwt = require('jsonwebtoken') as typeof import('jsonwebtoken');

const adminToken = jwt.sign(
  { role: 'ADMIN' },
  process.env.JWT_SECRET as string,
  { subject: 'admin-test-user', expiresIn: '1h', algorithm: 'HS256' },
);
const userToken = jwt.sign(
  { role: 'USER' },
  process.env.JWT_SECRET as string,
  { subject: 'user-test-user', expiresIn: '1h', algorithm: 'HS256' },
);

let eventSequence = 0;

const daysFromNow = (days: number) => new Date(Date.now() + days * 24 * 60 * 60 * 1000);

async function createEvent(overrides: Partial<Prisma.EventCreateInput> = {}) {
  eventSequence += 1;
  return prisma.event.create({
    data: {
      eventCode: `TEST-EVENT-${eventSequence}`,
      name: 'Test Event',
      description: 'Event API test',
      venue: 'Test Venue',
      category: 'Test',
      eventDate: daysFromNow(2),
      price: 1000,
      totalSeats: 20,
      availableSeats: 20,
      ...overrides,
    },
  });
}

describe('Event management API', () => {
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

  it('allows only admins to create events and initializes available seats', async () => {
    const eventDetails = {
      eventCode: 'ADMIN-CREATED-001',
      name: 'Admin Event',
      description: 'Created through the API',
      venue: 'Main Hall',
      category: 'Music',
      eventDate: daysFromNow(3).toISOString(),
      price: 2500,
      totalSeats: 60,
      availableSeats: 0,
    };

    expect((await request(app).post('/api/events').send(eventDetails)).status).toBe(401);
    expect(
      (
        await request(app)
          .post('/api/events')
          .set('Authorization', `Bearer ${userToken}`)
          .send(eventDetails)
      ).status,
    ).toBe(403);

    const response = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(eventDetails);

    expect(response.status).toBe(201);
    expect(response.body.eventCode).toBe('ADMIN-CREATED-001');
    expect(response.body.availableSeats).toBe(60);
    expect(response.body.totalSeats).toBe(60);

    const duplicate = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(eventDetails);

    expect(duplicate.status).toBe(409);
  });

  it('validates required fields, future dates, paise prices, and positive capacity', async () => {
    const validEvent = {
      eventCode: 'VALIDATION-EVENT',
      name: 'Validation Event',
      description: 'Validation test',
      venue: 'Test Venue',
      category: 'Test',
      eventDate: daysFromNow(3).toISOString(),
      price: 100,
      totalSeats: 10,
    };
    const invalidEvents = [
      { ...validEvent, eventCode: undefined },
      { ...validEvent, eventDate: daysFromNow(-1).toISOString() },
      { ...validEvent, price: -1 },
      { ...validEvent, price: 1.5 },
      { ...validEvent, totalSeats: 0 },
    ];

    for (const event of invalidEvents) {
      const response = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(event);
      expect(response.status).toBe(400);
    }

    expect(await prisma.event.count()).toBe(0);
  });

  it('publicly lists upcoming events and searches name, venue, and category', async () => {
    const nameMatch = await createEvent({
      eventCode: 'SEARCH-NAME',
      name: 'Jazz Evening',
      venue: 'Harbor Hall',
      category: 'Music',
    });
    const venueMatch = await createEvent({
      eventCode: 'SEARCH-VENUE',
      name: 'Comedy Show',
      venue: 'Harbor Hall',
      category: 'Comedy',
      eventDate: daysFromNow(5),
    });
    const categoryMatch = await createEvent({
      eventCode: 'SEARCH-CATEGORY',
      name: 'Art Workshop',
      venue: 'Studio East',
      category: 'Music',
      eventDate: daysFromNow(10),
    });
    await createEvent({
      eventCode: 'SEARCH-PAST',
      name: 'Past Jazz Evening',
      venue: 'Old Hall',
      category: 'Music',
      eventDate: daysFromNow(-2),
    });

    const defaultList = await request(app).get('/api/events');
    const nameSearch = await request(app).get('/api/events?search=jazz');
    const venueSearch = await request(app).get('/api/events?search=Harbor');
    const categorySearch = await request(app).get('/api/events?search=Comedy');

    expect(defaultList.status).toBe(200);
    expect(defaultList.body.map((event: { id: string }) => event.id)).toEqual([
      nameMatch.id,
      venueMatch.id,
      categoryMatch.id,
    ]);
    expect(nameSearch.body.map((event: { eventCode: string }) => event.eventCode)).toEqual([
      'SEARCH-NAME',
    ]);
    expect(venueSearch.body.map((event: { eventCode: string }) => event.eventCode)).toEqual([
      'SEARCH-NAME',
      'SEARCH-VENUE',
    ]);
    expect(categorySearch.body.map((event: { eventCode: string }) => event.eventCode)).toEqual([
      'SEARCH-VENUE',
    ]);
  });

  it('supports the assessment search endpoint and seats field alias', async () => {
    const event = await createEvent({
      eventCode: 'ASSESSMENT-ALIAS',
      name: 'Assessment Concert',
      venue: 'Assessment Hall',
      category: 'Music',
      totalSeats: 20,
      availableSeats: 12,
    });

    const search = await request(app).get('/api/events/search?search=Assessment');
    const addSeats = await request(app)
      .post(`/api/events/${event.id}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 50 });

    expect(search.status).toBe(200);
    expect(search.body.map((item: { eventCode: string }) => item.eventCode)).toEqual([
      'ASSESSMENT-ALIAS',
    ]);
    expect(addSeats.status).toBe(200);
    expect(addSeats.body).toMatchObject({
      id: event.id,
      totalSeats: 70,
      availableSeats: 62,
    });
  });

  it('filters events by inclusive date bounds and minimum/maximum prices', async () => {
    const firstDate = daysFromNow(2);
    const secondDate = daysFromNow(5);
    await createEvent({
      eventCode: 'FILTER-CHEAP',
      eventDate: firstDate,
      price: 1000,
    });
    await createEvent({
      eventCode: 'FILTER-MID',
      eventDate: secondDate,
      price: 3000,
    });
    await createEvent({
      eventCode: 'FILTER-EXPENSIVE',
      eventDate: daysFromNow(10),
      price: 5000,
    });

    const dateFrom = await request(app).get(
      `/api/events?dateFrom=${secondDate.toISOString().slice(0, 10)}`,
    );
    const dateTo = await request(app).get(
      `/api/events?dateTo=${firstDate.toISOString().slice(0, 10)}`,
    );
    const minimumPrice = await request(app).get('/api/events?minPrice=3000');
    const maximumPrice = await request(app).get('/api/events?maxPrice=1000');
    const priceRange = await request(app).get('/api/events?minPrice=2000&maxPrice=4000');

    expect(dateFrom.body.map((event: { eventCode: string }) => event.eventCode)).toEqual([
      'FILTER-MID',
      'FILTER-EXPENSIVE',
    ]);
    expect(dateTo.body.map((event: { eventCode: string }) => event.eventCode)).toEqual([
      'FILTER-CHEAP',
    ]);
    expect(minimumPrice.body.map((event: { eventCode: string }) => event.eventCode)).toEqual([
      'FILTER-MID',
      'FILTER-EXPENSIVE',
    ]);
    expect(maximumPrice.body.map((event: { eventCode: string }) => event.eventCode)).toEqual([
      'FILTER-CHEAP',
    ]);
    expect(priceRange.body.map((event: { eventCode: string }) => event.eventCode)).toEqual([
      'FILTER-MID',
    ]);
  });

  it('rejects invalid event-list query parameters', async () => {
    const invalidQueries = [
      '?dateFrom=not-a-date',
      '?dateTo=2026-02-30',
      '?minPrice=-1',
      '?minPrice=300&maxPrice=200',
      '?search=',
    ];

    for (const query of invalidQueries) {
      expect((await request(app).get(`/api/events${query}`)).status).toBe(400);
    }
  });

  it('returns event details publicly and 404 for missing events', async () => {
    const event = await createEvent();

    const response = await request(app).get(`/api/events/${event.id}`);
    const missing = await request(app).get('/api/events/missing-event-id');

    expect(response.status).toBe(200);
    expect(response.body.id).toBe(event.id);
    expect(missing.status).toBe(404);
  });

  it('allows only admins to update events and validates seat counts and duplicate codes', async () => {
    const event = await createEvent({ eventCode: 'UPDATE-ORIGINAL', availableSeats: 15 });
    const otherEvent = await createEvent({ eventCode: 'UPDATE-OTHER' });

    expect((await request(app).put(`/api/events/${event.id}`).send({ name: 'New Name' })).status)
      .toBe(401);
    expect(
      (
        await request(app)
          .put(`/api/events/${event.id}`)
          .set('Authorization', `Bearer ${userToken}`)
          .send({ name: 'New Name' })
      ).status,
    ).toBe(403);

    const invalidAvailability = await request(app)
      .put(`/api/events/${event.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ availableSeats: 21 });
    const invalidCapacity = await request(app)
      .put(`/api/events/${event.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ totalSeats: 10 });
    const duplicateCode = await request(app)
      .put(`/api/events/${event.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ eventCode: otherEvent.eventCode });
    const validUpdate = await request(app)
      .put(`/api/events/${event.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Updated Event', totalSeats: 10, availableSeats: 9 });

    expect(invalidAvailability.status).toBe(400);
    expect(invalidCapacity.status).toBe(400);
    expect(duplicateCode.status).toBe(409);
    expect(validUpdate.status).toBe(200);
    expect(validUpdate.body).toMatchObject({
      name: 'Updated Event',
      totalSeats: 10,
      availableSeats: 9,
    });
    expect(
      (
        await request(app)
          .put('/api/events/missing-event-id')
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ name: 'Does not exist' })
      ).status,
    ).toBe(404);
  });

  it('rejects reducing total seats below confirmed bookings', async () => {
    await prisma.user.create({
      data: {
        id: 'user-test-user',
        name: 'Booking Customer',
        email: 'booking-customer@example.com',
        password: '$2b$test-only-hash',
      },
    });
    const event = await createEvent({
      eventCode: 'CAPACITY-PROTECTED',
      totalSeats: 10,
      availableSeats: 10,
    });

    const booking = await request(app)
      .post(`/api/events/${event.id}/bookings`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ quantity: 5 });
    const update = await request(app)
      .put(`/api/events/${event.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ totalSeats: 5 });

    expect(booking.status).toBe(201);
    expect(update.status).toBe(400);
    await expect(
      prisma.event.findUniqueOrThrow({ where: { id: event.id } }),
    ).resolves.toMatchObject({
      totalSeats: 10,
      availableSeats: 5,
    });
  });

  it('allows admins to delete unbooked events but preserves events with booking history', async () => {
    const eventToDelete = await createEvent({ eventCode: 'DELETE-EMPTY' });

    expect((await request(app).delete(`/api/events/${eventToDelete.id}`)).status).toBe(401);
    expect(
      (
        await request(app)
          .delete(`/api/events/${eventToDelete.id}`)
          .set('Authorization', `Bearer ${userToken}`)
      ).status,
    ).toBe(403);

    const deleted = await request(app)
      .delete(`/api/events/${eventToDelete.id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(deleted.status).toBe(204);

    const bookedEvent = await createEvent({ eventCode: 'DELETE-BOOKED' });
    const user = await prisma.user.create({
      data: {
        name: 'Booking User',
        email: 'booking-user@example.com',
        password: '$2b$test-only-hash',
      },
    });
    const booking = await prisma.booking.create({
      data: {
        userId: user.id,
        eventId: bookedEvent.id,
        quantity: 1,
        unitPriceSnapshot: bookedEvent.price,
        totalPrice: bookedEvent.price,
      },
    });

    const rejectedDelete = await request(app)
      .delete(`/api/events/${bookedEvent.id}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(rejectedDelete.status).toBe(409);
    await expect(
      prisma.booking.findUnique({ where: { id: booking.id } }),
    ).resolves.not.toBeNull();
    await expect(
      prisma.event.findUnique({ where: { id: bookedEvent.id } }),
    ).resolves.not.toBeNull();
  });

  it('allows only admins to add seats and returns the updated event', async () => {
    const event = await createEvent({ totalSeats: 20, availableSeats: 12 });
    const path = `/api/events/${event.id}/seats`;

    expect((await request(app).post(path).send({ quantity: 5 })).status).toBe(401);

    const nonAdmin = await request(app)
      .post(path)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ quantity: 5 });
    expect(nonAdmin.status).toBe(403);

    const response = await request(app)
      .post(path)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ quantity: 5 });

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      id: event.id,
      totalSeats: 25,
      availableSeats: 17,
    });
  });

  it('rejects invalid quantities without changing the event', async () => {
    const event = await createEvent({ totalSeats: 20, availableSeats: 12 });
    const invalidQuantities: unknown[] = [0, -1, 1.5, '2', undefined];

    for (const quantity of invalidQuantities) {
      const response = await request(app)
        .post(`/api/events/${event.id}/seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(quantity === undefined ? {} : { quantity });
      expect(response.status).toBe(400);
    }

    await expect(
      prisma.event.findUniqueOrThrow({ where: { id: event.id } }),
    ).resolves.toMatchObject({
      totalSeats: 20,
      availableSeats: 12,
    });
  });

  it('returns 404 when adding seats to a missing event', async () => {
    const response = await request(app)
      .post('/api/events/missing-event-id/seats')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ quantity: 3 });

    expect(response.status).toBe(404);
  });

  it('keeps already-booked seats booked when additional seats are added', async () => {
    const event = await createEvent({ totalSeats: 20, availableSeats: 15 });
    const user = await prisma.user.create({
      data: {
        name: 'Seat Management User',
        email: 'seat-management@example.com',
        password: '$2b$test-only-hash',
      },
    });
    const booking = await prisma.booking.create({
      data: {
        userId: user.id,
        eventId: event.id,
        quantity: 5,
        unitPriceSnapshot: event.price,
        totalPrice: event.price * 5,
      },
    });

    const response = await request(app)
      .post(`/api/events/${event.id}/seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ quantity: 4 });

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      totalSeats: 24,
      availableSeats: 19,
    });
    await expect(
      prisma.booking.findUniqueOrThrow({ where: { id: booking.id } }),
    ).resolves.toMatchObject({
      quantity: 5,
      status: 'CONFIRMED',
    });
  });

  it('preserves all increments from concurrent admin requests', async () => {
    const event = await createEvent({ totalSeats: 20, availableSeats: 12 });
    const path = `/api/events/${event.id}/seats`;

    const responses = await Promise.all([
      request(app).post(path).set('Authorization', `Bearer ${adminToken}`).send({ quantity: 2 }),
      request(app).post(path).set('Authorization', `Bearer ${adminToken}`).send({ quantity: 3 }),
      request(app).post(path).set('Authorization', `Bearer ${adminToken}`).send({ quantity: 5 }),
    ]);

    expect(responses.map((response) => response.status)).toEqual([200, 200, 200]);
    await expect(
      prisma.event.findUniqueOrThrow({ where: { id: event.id } }),
    ).resolves.toMatchObject({
      totalSeats: 30,
      availableSeats: 22,
    });
  });
});
