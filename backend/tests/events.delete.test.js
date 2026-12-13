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

// Sends DELETE /api/events/:id as a freshly created user with the given role.
const deleteAs = async (role, id) => {
  const { token } = await createUserWithToken(role);
  return request(app)
    .delete(`/api/events/${id}`)
    .set('Authorization', `Bearer ${token}`);
};

describe('DELETE /api/events/:id', () => {
  it('rejects a request without a token (401)', async () => {
    const event = await createEvent();

    const res = await request(app).delete(`/api/events/${event.id}`);

    expect(res.statusCode).toBe(401);
  });

  it('forbids a normal user (403) and keeps the event', async () => {
    const event = await createEvent();

    const res = await deleteAs('user', event.id);

    expect(res.statusCode).toBe(403);
    expect(await Event.findById(event.id)).not.toBeNull();
  });

  it('rejects a malformed event id with 400', async () => {
    const res = await deleteAs('admin', 'not-a-real-id');

    expect(res.statusCode).toBe(400);
    expect(res.body.error).toMatch(/invalid event id/i);
  });

  it('returns 404 for an event that does not exist', async () => {
    const missingId = new mongoose.Types.ObjectId().toString();

    const res = await deleteAs('admin', missingId);

    expect(res.statusCode).toBe(404);
    expect(res.body.error).toMatch(/event not found/i);
  });

  it('lets an admin delete an event (200) and removes it from the database', async () => {
    const event = await createEvent();

    const res = await deleteAs('admin', event.id);

    expect(res.statusCode).toBe(200);
    expect(res.body.message).toMatch(/deleted/i);
    expect(await Event.findById(event.id)).toBeNull();
  });

  it('does not touch other events', async () => {
    const doomed = await createEvent({ name: 'Doomed' });
    const survivor = await createEvent({ name: 'Survivor' });

    await deleteAs('admin', doomed.id);

    const remaining = await Event.find();
    expect(remaining).toHaveLength(1);
    expect(remaining[0].id).toBe(survivor.id);
  });

  it('returns 404 when the same event is deleted twice', async () => {
    const event = await createEvent();
    await deleteAs('admin', event.id);

    const res = await deleteAs('admin', event.id);

    expect(res.statusCode).toBe(404);
  });
});