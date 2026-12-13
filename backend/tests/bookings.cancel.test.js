const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../src/app');
const Event = require('../src/models/Event');
const Booking = require('../src/models/Booking');
const db = require('./helpers/db');
const { createUserWithToken } = require('./helpers/auth');
const { createEvent, daysFromNow } = require('./helpers/events');
const { createBooking } = require('./helpers/bookings');

beforeAll(db.connect);
afterEach(db.clear);
afterAll(db.close);

// Sends POST /api/bookings/:id/cancel with the given token (or none).
const cancel = (token, bookingId) => {
  const req = request(app).post(`/api/bookings/${bookingId}/cancel`);
  if (token) req.set('Authorization', `Bearer ${token}`);
  return req;
};

// An upcoming event with 7 seats left, and a 3-ticket booking by `me`.
// (Seats are set by hand because createBooking does not touch the event.)
const setup = async () => {
  const me = await createUserWithToken('user');
  const event = await createEvent({ seatsAvailable: 7, date: daysFromNow(5) });
  const booking = await createBooking({ user: me.user, event, tickets: 3 });
  return { me, event, booking };
};

describe('POST /api/bookings/:id/cancel', () => {
  it('rejects a request without a token (401)', async () => {
    const { booking } = await setup();

    const res = await cancel(null, booking.id);

    expect(res.statusCode).toBe(401);
  });

  it('rejects a malformed booking id with 400', async () => {
    const { me } = await setup();

    const res = await cancel(me.token, 'not-a-real-id');

    expect(res.statusCode).toBe(400);
    expect(res.body.error).toMatch(/invalid booking id/i);
  });

  it('returns 404 for a booking that does not exist', async () => {
    const { me } = await setup();
    const missingId = new mongoose.Types.ObjectId().toString();

    const res = await cancel(me.token, missingId);

    expect(res.statusCode).toBe(404);
    expect(res.body.error).toMatch(/booking not found/i);
  });

  describe('ownership', () => {
    it("forbids cancelling someone else's booking (403) and changes nothing", async () => {
      const { event, booking } = await setup();
      const stranger = await createUserWithToken('user');

      const res = await cancel(stranger.token, booking.id);

      expect(res.statusCode).toBe(403);
      expect((await Booking.findById(booking.id)).status).toBe('confirmed');
      expect((await Event.findById(event.id)).seatsAvailable).toBe(7);
    });

    it("forbids even an admin from cancelling someone else's booking (403)", async () => {
      const { booking } = await setup();
      const admin = await createUserWithToken('admin');

      const res = await cancel(admin.token, booking.id);

      expect(res.statusCode).toBe(403);
      expect((await Booking.findById(booking.id)).status).toBe('confirmed');
    });
  });

  describe('successful cancellation', () => {
    it('returns 200 with the booking marked as cancelled', async () => {
      const { me, booking } = await setup();

      const res = await cancel(me.token, booking.id);

      expect(res.statusCode).toBe(200);
      expect(res.body.booking).toMatchObject({
        id: booking.id,
        status: 'cancelled',
        tickets: 3,
      });
    });

    it('saves the cancelled status to the database', async () => {
      const { me, booking } = await setup();

      await cancel(me.token, booking.id);

      expect((await Booking.findById(booking.id)).status).toBe('cancelled');
    });

    it("returns the booking's tickets to the seats available", async () => {
      const { me, event, booking } = await setup();

      await cancel(me.token, booking.id);

      expect((await Event.findById(event.id)).seatsAvailable).toBe(10);
    });

    it('restores the original seat count after a real book-then-cancel flow', async () => {
      const me = await createUserWithToken('user');
      const event = await createEvent({ seatsAvailable: 20 });

      const booked = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${me.token}`)
        .send({ tickets: 4 });
      expect((await Event.findById(event.id)).seatsAvailable).toBe(16);

      await cancel(me.token, booked.body.booking.id);

      expect((await Event.findById(event.id)).seatsAvailable).toBe(20);
    });
  });

  describe('cancelling twice', () => {
    it('rejects the second cancel with 409 and returns the seats only once', async () => {
      const { me, event, booking } = await setup();
      await cancel(me.token, booking.id);

      const res = await cancel(me.token, booking.id);

      expect(res.statusCode).toBe(409);
      expect(res.body.error).toMatch(/already cancelled/i);
      expect((await Event.findById(event.id)).seatsAvailable).toBe(10);
    });

    it('returns the seats only once when two cancels arrive at the same time', async () => {
      const { me, event, booking } = await setup();

      const results = await Promise.all([
        cancel(me.token, booking.id),
        cancel(me.token, booking.id),
      ]);

      const statuses = results.map((r) => r.statusCode).sort();
      expect(statuses).toEqual([200, 409]);
      expect((await Event.findById(event.id)).seatsAvailable).toBe(10);
    });
  });

  it('rejects cancelling once the event has started (400) and changes nothing', async () => {
    const me = await createUserWithToken('user');
    const event = await createEvent({ seatsAvailable: 7, date: daysFromNow(-1) });
    const booking = await createBooking({ user: me.user, event, tickets: 3 });

    const res = await cancel(me.token, booking.id);

    expect(res.statusCode).toBe(400);
    expect(res.body.error).toMatch(/already started/i);
    expect((await Booking.findById(booking.id)).status).toBe('confirmed');
    expect((await Event.findById(event.id)).seatsAvailable).toBe(7);
  });
});