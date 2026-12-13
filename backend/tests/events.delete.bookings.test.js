const request = require('supertest');
const app = require('../src/app');
const Event = require('../src/models/Event');
const db = require('./helpers/db');
const { createUserWithToken } = require('./helpers/auth');
const { createEvent } = require('./helpers/events');
const { createBooking } = require('./helpers/bookings');

beforeAll(db.connect);
afterEach(db.clear);
afterAll(db.close);

// Sends DELETE /api/events/:id as an admin.
const deleteAsAdmin = async (eventId) => {
  const { token } = await createUserWithToken('admin');
  return request(app)
    .delete(`/api/events/${eventId}`)
    .set('Authorization', `Bearer ${token}`);
};

describe('DELETE /api/events/:id with bookings', () => {
  it('refuses to delete an event that has confirmed bookings (409)', async () => {
    const buyer = await createUserWithToken('user');
    const event = await createEvent();
    await createBooking({ user: buyer.user, event, tickets: 2 });

    const res = await deleteAsAdmin(event.id);

    expect(res.statusCode).toBe(409);
    expect(res.body.error).toMatch(/confirmed bookings/i);
    expect(await Event.findById(event.id)).not.toBeNull();
  });

  it('deletes an event whose bookings are all cancelled', async () => {
    const buyer = await createUserWithToken('user');
    const event = await createEvent();
    await createBooking({ user: buyer.user, event, status: 'cancelled' });

    const res = await deleteAsAdmin(event.id);

    expect(res.statusCode).toBe(200);
    expect(await Event.findById(event.id)).toBeNull();
  });

  it('allows deleting again once the confirmed booking is cancelled', async () => {
    const buyer = await createUserWithToken('user');
    const event = await createEvent();
    const booking = await createBooking({ user: buyer.user, event });

    const blocked = await deleteAsAdmin(event.id);
    expect(blocked.statusCode).toBe(409);

    await request(app)
      .post(`/api/bookings/${booking.id}/cancel`)
      .set('Authorization', `Bearer ${buyer.token}`);

    const res = await deleteAsAdmin(event.id);
    expect(res.statusCode).toBe(200);
  });

  it("is not blocked by confirmed bookings of a different event", async () => {
    const buyer = await createUserWithToken('user');
    const busyEvent = await createEvent();
    const quietEvent = await createEvent();
    await createBooking({ user: buyer.user, event: busyEvent });

    const res = await deleteAsAdmin(quietEvent.id);

    expect(res.statusCode).toBe(200);
  });
});