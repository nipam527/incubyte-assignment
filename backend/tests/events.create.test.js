const request = require('supertest');
const app = require('../src/app');
const db = require('./helpers/db');
const { createUserWithToken } = require('./helpers/auth');

beforeAll(db.connect);
afterEach(db.clear);
afterAll(db.close);

const daysFromNow = (days) =>
  new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();

const validEvent = () => ({
  code: 'ROCK-2027',
  name: 'Rock Night',
  venue: 'Sabarmati Riverfront',
  category: 'concert',
  date: daysFromNow(10),
  price: 499,
  seatsAvailable: 100,
});

describe('POST /api/events', () => {
  it('rejects a request without a token (401)', async () => {
    const res = await request(app).post('/api/events').send(validEvent());

    expect(res.statusCode).toBe(401);
  });

  it('forbids a normal user (403)', async () => {
    const { token } = await createUserWithToken('user');

    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${token}`)
      .send(validEvent());

    expect(res.statusCode).toBe(403);
  });

  it('lets an admin create an event (201)', async () => {
    const { token } = await createUserWithToken('admin');

    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${token}`)
      .send(validEvent());

    expect(res.statusCode).toBe(201);
    expect(res.body.event).toMatchObject({
      code: 'ROCK-2027',
      name: 'Rock Night',
      venue: 'Sabarmati Riverfront',
      category: 'concert',
      price: 499,
      seatsAvailable: 100,
    });
    expect(res.body.event.id).toBeDefined();
  });

  it('normalises the event code to upper case', async () => {
    const { token } = await createUserWithToken('admin');

    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${token}`)
      .send({ ...validEvent(), code: '  rock-2027 ' });

    expect(res.statusCode).toBe(201);
    expect(res.body.event.code).toBe('ROCK-2027');
  });

  it('rejects a duplicate event code with 409, ignoring letter case', async () => {
    const { token } = await createUserWithToken('admin');
    await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${token}`)
      .send(validEvent());

    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${token}`)
      .send({ ...validEvent(), code: 'rock-2027', name: 'Another Show' });

    expect(res.statusCode).toBe(409);
    expect(res.body.error).toMatch(/event code already exists/i);
  });

  it.each([
    ['missing code', { code: undefined }],
    ['empty name', { name: '   ' }],
    ['missing venue', { venue: undefined }],
    ['unknown category', { category: 'circus' }],
    ['invalid date', { date: 'not-a-date' }],
    ['missing date', { date: undefined }],
    ['negative price', { price: -5 }],
    ['price sent as text', { price: '499' }],
    ['fractional seats', { seatsAvailable: 10.5 }],
    ['negative seats', { seatsAvailable: -1 }],
  ])('rejects %s with 400', async (_label, override) => {
    const { token } = await createUserWithToken('admin');

    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${token}`)
      .send({ ...validEvent(), ...override });

    expect(res.statusCode).toBe(400);
    expect(res.body.error).toBeDefined();
  });
});