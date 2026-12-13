const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../src/app');
const Event = require('../src/models/Event');
const db = require('./helpers/db');
const { createUserWithToken } = require('./helpers/auth');
const { createEvent, daysFromNow } = require('./helpers/events');

beforeAll(db.connect);
afterEach(db.clear);
afterAll(db.close);

// A complete, valid set of event details (seatsAvailable is not part of an update).
const details = (overrides = {}) => ({
  code: 'NEW-CODE',
  name: 'Updated Name',
  venue: 'New Venue',
  category: 'sports',
  date: daysFromNow(20).toISOString(),
  price: 750,
  ...overrides,
});

// Sends PUT /api/events/:id as a freshly created user with the given role.
const updateAs = async (role, id, body) => {
  const { token } = await createUserWithToken(role);
  return request(app)
    .put(`/api/events/${id}`)
    .set('Authorization', `Bearer ${token}`)
    .send(body);
};

describe('PUT /api/events/:id', () => {
  it('rejects a request without a token (401)', async () => {
    const event = await createEvent();

    const res = await request(app).put(`/api/events/${event.id}`).send(details());

    expect(res.statusCode).toBe(401);
  });

  it('forbids a normal user (403)', async () => {
    const event = await createEvent();

    const res = await updateAs('user', event.id, details());

    expect(res.statusCode).toBe(403);
  });

  it('rejects a malformed event id with 400', async () => {
    const res = await updateAs('admin', 'not-a-real-id', details());

    expect(res.statusCode).toBe(400);
    expect(res.body.error).toMatch(/invalid event id/i);
  });

  it('returns 404 for an event that does not exist', async () => {
    const missingId = new mongoose.Types.ObjectId().toString();

    const res = await updateAs('admin', missingId, details());

    expect(res.statusCode).toBe(404);
    expect(res.body.error).toMatch(/event not found/i);
  });

  it('lets an admin update the event details (200)', async () => {
    const event = await createEvent({ name: 'Old Name', price: 100 });

    const res = await updateAs('admin', event.id, details());

    expect(res.statusCode).toBe(200);
    expect(res.body.event).toMatchObject({
      id: event.id,
      code: 'NEW-CODE',
      name: 'Updated Name',
      venue: 'New Venue',
      category: 'sports',
      price: 750,
    });
  });

  it('saves the changes to the database', async () => {
    const event = await createEvent({ name: 'Old Name' });

    await updateAs('admin', event.id, details());

    const saved = await Event.findById(event.id);
    expect(saved.name).toBe('Updated Name');
    expect(saved.price).toBe(750);
  });

  it('normalises the event code to upper case', async () => {
    const event = await createEvent();

    const res = await updateAs('admin', event.id, details({ code: '  fresh-code ' }));

    expect(res.statusCode).toBe(200);
    expect(res.body.event.code).toBe('FRESH-CODE');
  });

  it('ignores seatsAvailable: seats change only through bookings and add-seats', async () => {
    const event = await createEvent({ seatsAvailable: 40 });

    const res = await updateAs('admin', event.id, details({ seatsAvailable: 999 }));

    expect(res.statusCode).toBe(200);
    expect(res.body.event.seatsAvailable).toBe(40);
  });

  it('allows an event to keep its own code', async () => {
    const event = await createEvent({ code: 'KEEP-ME' });

    const res = await updateAs('admin', event.id, details({ code: 'keep-me' }));

    expect(res.statusCode).toBe(200);
    expect(res.body.event.code).toBe('KEEP-ME');
  });

  it('rejects a code that belongs to another event with 409', async () => {
    await createEvent({ code: 'TAKEN' });
    const other = await createEvent({ code: 'OTHER' });

    const res = await updateAs('admin', other.id, details({ code: 'taken' }));

    expect(res.statusCode).toBe(409);
    expect(res.body.error).toMatch(/event code already exists/i);
  });

  it.each([
    ['missing code', { code: undefined }],
    ['empty name', { name: '   ' }],
    ['unknown category', { category: 'circus' }],
    ['invalid date', { date: 'not-a-date' }],
    ['negative price', { price: -5 }],
    ['price sent as text', { price: '750' }],
  ])('rejects %s with 400 and leaves the event unchanged', async (_label, override) => {
    const event = await createEvent({ name: 'Original' });

    const res = await updateAs('admin', event.id, details(override));

    expect(res.statusCode).toBe(400);
    const saved = await Event.findById(event.id);
    expect(saved.name).toBe('Original');
  });
});