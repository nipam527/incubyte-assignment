const request = require('supertest');
const app = require('../src/app');
const db = require('./helpers/db');
const { createUserWithToken } = require('./helpers/auth');
const { createEvent, daysFromNow } = require('./helpers/events');

beforeAll(db.connect);
afterEach(db.clear);
afterAll(db.close);

describe('GET /api/events', () => {
  it('rejects a request without a token (401)', async () => {
    const res = await request(app).get('/api/events');

    expect(res.statusCode).toBe(401);
  });

  it('returns an empty list when there are no events', async () => {
    const { token } = await createUserWithToken('user');

    const res = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${token}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.events).toEqual([]);
  });

  it('lets a normal user list upcoming events', async () => {
    const { token } = await createUserWithToken('user');
    await createEvent({ name: 'Rock Night' });

    const res = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${token}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.events).toHaveLength(1);
    expect(res.body.events[0].name).toBe('Rock Night');
  });

  it('excludes events that have already started', async () => {
    const { token } = await createUserWithToken('user');
    await createEvent({ name: 'Past Show', date: daysFromNow(-1) });
    await createEvent({ name: 'Future Show', date: daysFromNow(5) });

    const res = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${token}`);

    const names = res.body.events.map((e) => e.name);
    expect(names).toEqual(['Future Show']);
  });

  it('sorts events by date, soonest first', async () => {
    const { token } = await createUserWithToken('user');
    await createEvent({ name: 'Later', date: daysFromNow(30) });
    await createEvent({ name: 'Soonest', date: daysFromNow(2) });
    await createEvent({ name: 'Middle', date: daysFromNow(10) });

    const res = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${token}`);

    const names = res.body.events.map((e) => e.name);
    expect(names).toEqual(['Soonest', 'Middle', 'Later']);
  });

  it('still lists sold-out events so the UI can show them as sold out', async () => {
    const { token } = await createUserWithToken('user');
    await createEvent({ name: 'Sold Out Show', seatsAvailable: 0 });

    const res = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${token}`);

    expect(res.body.events).toHaveLength(1);
    expect(res.body.events[0].seatsAvailable).toBe(0);
  });
});