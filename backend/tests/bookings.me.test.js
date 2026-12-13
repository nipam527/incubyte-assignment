const request = require('supertest');
const app = require('../src/app');
const Event = require('../src/models/Event');
const db = require('./helpers/db');
const { createUserWithToken } = require('./helpers/auth');
const { createEvent, daysFromNow } = require('./helpers/events');
const { createBooking } = require('./helpers/bookings');

beforeAll(db.connect);
afterEach(db.clear);
afterAll(db.close);

const getMyBookings = (token) => {
  const req = request(app).get('/api/bookings/me');
  if (token) req.set('Authorization', `Bearer ${token}`);
  return req;
};

describe('GET /api/bookings/me', () => {
  it('rejects a request without a token (401)', async () => {
    const res = await getMyBookings(null);

    expect(res.statusCode).toBe(401);
  });

  it('returns an empty list when the user has no bookings', async () => {
    const { token } = await createUserWithToken('user');

    const res = await getMyBookings(token);

    expect(res.statusCode).toBe(200);
    expect(res.body.bookings).toEqual([]);
  });

  it("returns only the logged-in user's bookings", async () => {
    const me = await createUserWithToken('user');
    const someoneElse = await createUserWithToken('user');
    const event = await createEvent();
    await createBooking({ user: me.user, event, tickets: 2 });
    await createBooking({ user: someoneElse.user, event, tickets: 5 });

    const res = await getMyBookings(me.token);

    expect(res.body.bookings).toHaveLength(1);
    expect(res.body.bookings[0].tickets).toBe(2);
    expect(res.body.bookings[0].user).toBe(me.user.id);
  });

  it('sorts bookings by booking time, newest first', async () => {
    const me = await createUserWithToken('user');
    const event = await createEvent();
    await createBooking({
      user: me.user,
      event,
      tickets: 1,
      bookedAt: new Date(Date.now() - 3 * 60 * 1000),
    });
    await createBooking({
      user: me.user,
      event,
      tickets: 3,
      bookedAt: new Date(Date.now() - 1 * 60 * 1000),
    });
    await createBooking({
      user: me.user,
      event,
      tickets: 2,
      bookedAt: new Date(Date.now() - 2 * 60 * 1000),
    });

    const res = await getMyBookings(me.token);

    expect(res.body.bookings.map((b) => b.tickets)).toEqual([3, 2, 1]);
  });

  it('includes the booking details and the event details', async () => {
    const me = await createUserWithToken('user');
    const event = await createEvent({
      code: 'JAZZ-1',
      name: 'Jazz Night',
      venue: 'Blue Hall',
      price: 300,
    });
    await createBooking({ user: me.user, event, tickets: 2 });

    const res = await getMyBookings(me.token);

    expect(res.body.bookings[0]).toMatchObject({
      tickets: 2,
      totalPrice: 600,
      status: 'confirmed',
      event: {
        id: event.id,
        code: 'JAZZ-1',
        name: 'Jazz Night',
        venue: 'Blue Hall',
      },
    });
    expect(res.body.bookings[0].id).toBeDefined();
    expect(res.body.bookings[0].event.date).toBeDefined();
  });

  it('includes cancelled bookings with their status', async () => {
    const me = await createUserWithToken('user');
    const event = await createEvent();
    await createBooking({ user: me.user, event, status: 'cancelled' });

    const res = await getMyBookings(me.token);

    expect(res.body.bookings).toHaveLength(1);
    expect(res.body.bookings[0].status).toBe('cancelled');
  });

  describe('canCancel flag', () => {
    it('is true for a confirmed booking on an upcoming event', async () => {
      const me = await createUserWithToken('user');
      const event = await createEvent({ date: daysFromNow(5) });
      await createBooking({ user: me.user, event });

      const res = await getMyBookings(me.token);

      expect(res.body.bookings[0].canCancel).toBe(true);
    });

    it('is false for an already cancelled booking', async () => {
      const me = await createUserWithToken('user');
      const event = await createEvent({ date: daysFromNow(5) });
      await createBooking({ user: me.user, event, status: 'cancelled' });

      const res = await getMyBookings(me.token);

      expect(res.body.bookings[0].canCancel).toBe(false);
    });

    it('is false once the event has started', async () => {
      const me = await createUserWithToken('user');
      const event = await createEvent({ date: daysFromNow(-1) });
      await createBooking({ user: me.user, event });

      const res = await getMyBookings(me.token);

      expect(res.body.bookings[0].canCancel).toBe(false);
    });
  });

  it('still lists a booking whose event was deleted, with event null', async () => {
    const me = await createUserWithToken('user');
    const event = await createEvent();
    await createBooking({ user: me.user, event, status: 'cancelled' });
    await Event.findByIdAndDelete(event.id);

    const res = await getMyBookings(me.token);

    expect(res.statusCode).toBe(200);
    expect(res.body.bookings).toHaveLength(1);
    expect(res.body.bookings[0].event).toBeNull();
    expect(res.body.bookings[0].canCancel).toBe(false);
  });
});