const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../src/app');
const Event = require('../src/models/Event');
const Booking = require('../src/models/Booking');
const eventService = require('../src/services/eventService');
const db = require('./helpers/db');
const { createUserWithToken } = require('./helpers/auth');
const { createEvent, daysFromNow } = require('./helpers/events');
const { createBooking } = require('./helpers/bookings');

beforeAll(db.connect);
afterEach(async () => {
  jest.restoreAllMocks();
  await db.clear();
});
afterAll(db.close);

// What MongoDB throws when a unique index is violated.
const duplicateKeyError = () =>
  Object.assign(new Error('E11000 duplicate key error'), { code: 11000 });

const eventDetails = () => ({
  code: 'RACE-1',
  name: 'Race Night',
  venue: 'Test Arena',
  category: 'concert',
  date: daysFromNow(5).toISOString(),
  price: 100,
});

describe('duplicate event codes that slip past the pre-check (race condition)', () => {
  it('createEvent maps a duplicate-key error from the database to 409', async () => {
    jest.spyOn(Event, 'exists').mockResolvedValueOnce(null);
    jest.spyOn(Event, 'create').mockRejectedValueOnce(duplicateKeyError());

    await expect(
      eventService.createEvent({ ...eventDetails(), seatsAvailable: 10 })
    ).rejects.toMatchObject({ statusCode: 409 });
  });

  it('createEvent rethrows any other database error unchanged', async () => {
    jest.spyOn(Event, 'exists').mockResolvedValueOnce(null);
    jest.spyOn(Event, 'create').mockRejectedValueOnce(new Error('db down'));

    await expect(
      eventService.createEvent({ ...eventDetails(), seatsAvailable: 10 })
    ).rejects.toThrow('db down');
  });

  it('updateEvent maps a duplicate-key error from the database to 409', async () => {
    const id = new mongoose.Types.ObjectId().toString();
    jest.spyOn(Event, 'exists').mockResolvedValueOnce(null);
    jest.spyOn(Event, 'findByIdAndUpdate').mockRejectedValueOnce(duplicateKeyError());

    await expect(eventService.updateEvent(id, eventDetails())).rejects.toMatchObject({
      statusCode: 409,
    });
  });
});

describe('keeping seats consistent when something fails halfway', () => {
  it('gives the seats back if the booking cannot be saved', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    const { token } = await createUserWithToken('user');
    const event = await createEvent({ seatsAvailable: 10 });
    jest.spyOn(Booking, 'create').mockRejectedValueOnce(new Error('db down'));

    const res = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${token}`)
      .send({ tickets: 3 });

    expect(res.statusCode).toBe(500);
    expect(res.body.error).toBe('Internal server error');
    expect((await Event.findById(event.id)).seatsAvailable).toBe(10);
  });

  it('keeps the booking confirmed if the seats cannot be returned on cancel', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    const me = await createUserWithToken('user');
    const event = await createEvent({ seatsAvailable: 7 });
    const booking = await createBooking({ user: me.user, event, tickets: 3 });
    jest.spyOn(Event, 'updateOne').mockRejectedValueOnce(new Error('db down'));

    const res = await request(app)
      .post(`/api/bookings/${booking.id}/cancel`)
      .set('Authorization', `Bearer ${me.token}`);

    expect(res.statusCode).toBe(500);
    expect((await Booking.findById(booking.id)).status).toBe('confirmed');
    expect((await Event.findById(event.id)).seatsAvailable).toBe(7);
  });
});