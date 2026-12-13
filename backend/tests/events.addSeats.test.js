const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../src/app');
const Event = require('../src/models/Event');
const db = require('./helpers/db');
const { createUserWithToken } = require('./helpers/auth');
const { createEvent } = require('./helpers/events');

beforeAll(db.connect);
afterEach(db.clear);
afterAll(db.close);

// Sends POST /api/events/:id/add-seats with the given token (or none).
const addSeats = (token, eventId, body) => {
  const req = request(app).post(`/api/events/${eventId}/add-seats`);
  if (token) req.set('Authorization', `Bearer ${token}`);
  return req.send(body);
};

describe('POST /api/events/:id/add-seats', () => {
  it('rejects a request without a token (401)', async () => {
    const event = await createEvent();

    const res = await addSeats(null, event.id, { seats: 10 });

    expect(res.statusCode).toBe(401);
  });

  it('forbids a normal user (403) and leaves the seats unchanged', async () => {
    const { token } = await createUserWithToken('user');
    const event = await createEvent({ seatsAvailable: 40 });

    const res = await addSeats(token, event.id, { seats: 10 });

    expect(res.statusCode).toBe(403);
    expect((await Event.findById(event.id)).seatsAvailable).toBe(40);
  });

  it('rejects a malformed event id with 400', async () => {
    const { token } = await createUserWithToken('admin');

    const res = await addSeats(token, 'not-a-real-id', { seats: 10 });

    expect(res.statusCode).toBe(400);
    expect(res.body.error).toMatch(/invalid event id/i);
  });

  it('returns 404 for an event that does not exist', async () => {
    const { token } = await createUserWithToken('admin');
    const missingId = new mongoose.Types.ObjectId().toString();

    const res = await addSeats(token, missingId, { seats: 10 });

    expect(res.statusCode).toBe(404);
    expect(res.body.error).toMatch(/event not found/i);
  });

  it('adds the seats to the current count and returns the event (200)', async () => {
    const { token } = await createUserWithToken('admin');
    const event = await createEvent({ seatsAvailable: 40 });

    const res = await addSeats(token, event.id, { seats: 50 });

    expect(res.statusCode).toBe(200);
    expect(res.body.event).toMatchObject({ id: event.id, seatsAvailable: 90 });
    expect((await Event.findById(event.id)).seatsAvailable).toBe(90);
  });

  it('makes a sold-out event bookable again', async () => {
    const admin = await createUserWithToken('admin');
    const buyer = await createUserWithToken('user');
    const event = await createEvent({ seatsAvailable: 0 });

    await addSeats(admin.token, event.id, { seats: 2 });
    const res = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${buyer.token}`)
      .send({ tickets: 2 });

    expect(res.statusCode).toBe(201);
  });

  it.each([
    ['zero seats', { seats: 0 }],
    ['negative seats', { seats: -5 }],
    ['fractional seats', { seats: 2.5 }],
    ['seats sent as text', { seats: '50' }],
    ['missing seats', {}],
  ])('rejects %s with 400 and leaves the event unchanged', async (_label, body) => {
    const { token } = await createUserWithToken('admin');
    const event = await createEvent({ seatsAvailable: 40 });

    const res = await addSeats(token, event.id, body);

    expect(res.statusCode).toBe(400);
    expect(res.body.error).toBeDefined();
    expect((await Event.findById(event.id)).seatsAvailable).toBe(40);
  });

  it('counts both updates when two admins add seats at the same time', async () => {
    const first = await createUserWithToken('admin');
    const second = await createUserWithToken('admin');
    const event = await createEvent({ seatsAvailable: 10 });

    await Promise.all([
      addSeats(first.token, event.id, { seats: 5 }),
      addSeats(second.token, event.id, { seats: 7 }),
    ]);

    expect((await Event.findById(event.id)).seatsAvailable).toBe(22);
  });
});