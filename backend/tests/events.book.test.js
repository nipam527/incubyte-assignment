const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../src/app');
const Event = require('../src/models/Event');
const Booking = require('../src/models/Booking');
const db = require('./helpers/db');
const { createUserWithToken } = require('./helpers/auth');
const { createEvent, daysFromNow } = require('./helpers/events');

beforeAll(db.connect);
afterEach(db.clear);
afterAll(db.close);

// Sends POST /api/events/:id/book with the given token (or none).
const book = (token, eventId, body) => {
  const req = request(app).post(`/api/events/${eventId}/book`);
  if (token) req.set('Authorization', `Bearer ${token}`);
  return req.send(body);
};

describe('POST /api/events/:id/book', () => {
  it('rejects a request without a token (401)', async () => {
    const event = await createEvent();

    const res = await book(null, event.id, { tickets: 1 });

    expect(res.statusCode).toBe(401);
  });

  it('rejects a malformed event id with 400', async () => {
    const { token } = await createUserWithToken('user');

    const res = await book(token, 'not-a-real-id', { tickets: 1 });

    expect(res.statusCode).toBe(400);
    expect(res.body.error).toMatch(/invalid event id/i);
  });

  it('returns 404 for an event that does not exist', async () => {
    const { token } = await createUserWithToken('user');
    const missingId = new mongoose.Types.ObjectId().toString();

    const res = await book(token, missingId, { tickets: 1 });

    expect(res.statusCode).toBe(404);
    expect(res.body.error).toMatch(/event not found/i);
  });

  describe('successful booking', () => {
    it('creates a confirmed booking with the total price (201)', async () => {
      const { user, token } = await createUserWithToken('user');
      const event = await createEvent({ price: 250, seatsAvailable: 50 });

      const res = await book(token, event.id, { tickets: 3 });

      expect(res.statusCode).toBe(201);
      expect(res.body.booking).toMatchObject({
        user: user.id,
        event: event.id,
        tickets: 3,
        totalPrice: 750,
        status: 'confirmed',
      });
      expect(res.body.booking.id).toBeDefined();
      expect(new Date(res.body.booking.bookedAt).getTime()).toBeCloseTo(
        Date.now(),
        -4 // within roughly 10 seconds
      );
    });

    it('stores the booking in the database', async () => {
      const { user, token } = await createUserWithToken('user');
      const event = await createEvent({ price: 100 });

      await book(token, event.id, { tickets: 2 });

      const saved = await Booking.find({ user: user.id });
      expect(saved).toHaveLength(1);
      expect(saved[0].totalPrice).toBe(200);
    });

    it('decreases the seats available by the number of tickets', async () => {
      const { token } = await createUserWithToken('user');
      const event = await createEvent({ seatsAvailable: 10 });

      await book(token, event.id, { tickets: 4 });

      const updated = await Event.findById(event.id);
      expect(updated.seatsAvailable).toBe(6);
    });

    it('allows booking every remaining seat', async () => {
      const { token } = await createUserWithToken('user');
      const event = await createEvent({ seatsAvailable: 5 });

      const res = await book(token, event.id, { tickets: 5 });

      expect(res.statusCode).toBe(201);
      expect((await Event.findById(event.id)).seatsAvailable).toBe(0);
    });

    it('keeps the booked total even if the event price changes later', async () => {
      const { user, token } = await createUserWithToken('user');
      const event = await createEvent({ price: 100 });
      await book(token, event.id, { tickets: 2 });

      await Event.findByIdAndUpdate(event.id, { price: 999 });

      const saved = await Booking.findOne({ user: user.id });
      expect(saved.totalPrice).toBe(200);
    });
  });

  describe('invalid requests leave everything unchanged', () => {
    it.each([
      ['zero tickets', { tickets: 0 }],
      ['negative tickets', { tickets: -2 }],
      ['fractional tickets', { tickets: 1.5 }],
      ['tickets sent as text', { tickets: '2' }],
      ['missing tickets', {}],
      ['more tickets than seats available', { tickets: 11 }],
    ])('rejects %s with 400', async (_label, body) => {
      const { token } = await createUserWithToken('user');
      const event = await createEvent({ seatsAvailable: 10 });

      const res = await book(token, event.id, body);

      expect(res.statusCode).toBe(400);
      expect(res.body.error).toBeDefined();
      expect((await Event.findById(event.id)).seatsAvailable).toBe(10);
      expect(await Booking.countDocuments()).toBe(0);
    });

    it('rejects booking a sold-out event with 400', async () => {
      const { token } = await createUserWithToken('user');
      const event = await createEvent({ seatsAvailable: 0 });

      const res = await book(token, event.id, { tickets: 1 });

      expect(res.statusCode).toBe(400);
      expect(await Booking.countDocuments()).toBe(0);
    });

    it('rejects booking an event that has already started with 400', async () => {
      const { token } = await createUserWithToken('user');
      const event = await createEvent({ date: daysFromNow(-1), seatsAvailable: 10 });

      const res = await book(token, event.id, { tickets: 1 });

      expect(res.statusCode).toBe(400);
      expect(res.body.error).toMatch(/already started/i);
      expect((await Event.findById(event.id)).seatsAvailable).toBe(10);
      expect(await Booking.countDocuments()).toBe(0);
    });
  });

  it('never sells the same last seat twice when two people book at once', async () => {
    const first = await createUserWithToken('user');
    const second = await createUserWithToken('user');
    const event = await createEvent({ seatsAvailable: 1 });

    const results = await Promise.all([
      book(first.token, event.id, { tickets: 1 }),
      book(second.token, event.id, { tickets: 1 }),
    ]);

    const statuses = results.map((r) => r.statusCode).sort();
    expect(statuses).toEqual([201, 400]);
    expect((await Event.findById(event.id)).seatsAvailable).toBe(0);
    expect(await Booking.countDocuments()).toBe(1);
  });
});