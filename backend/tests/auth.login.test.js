const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../src/app');
const db = require('./helpers/db');

beforeAll(db.connect);
afterEach(db.clear);
afterAll(db.close);

const credentials = { email: 'nipam@example.com', password: 'secret123' };

// Every login test starts with one registered user.
beforeEach(async () => {
  await request(app)
    .post('/api/auth/register')
    .send({ name: 'Nipam', ...credentials });
});

describe('POST /api/auth/login', () => {
  it('returns 200 with a user and a signed JWT', async () => {
    const res = await request(app).post('/api/auth/login').send(credentials);

    expect(res.statusCode).toBe(200);
    expect(res.body.user.email).toBe(credentials.email);
    expect(res.body.user.password).toBeUndefined();

    const payload = jwt.verify(res.body.token, process.env.JWT_SECRET);
    expect(payload).toMatchObject({ id: res.body.user.id, role: 'user' });
  });

  it('rejects a wrong password with 401', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ ...credentials, password: 'wrong-password' });

    expect(res.statusCode).toBe(401);
    expect(res.body.error).toBe('Invalid email or password');
  });

  it('gives the same 401 message for an unknown email', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'ghost@example.com', password: 'secret123' });

    expect(res.statusCode).toBe(401);
    expect(res.body.error).toBe('Invalid email or password');
  });

  it.each([
    ['missing password', { email: credentials.email }],
    ['missing email', { password: credentials.password }],
    ['non-string email (injection attempt)', { email: { $gt: '' }, password: 'x' }],
  ])('rejects %s with 400', async (_label, body) => {
    const res = await request(app).post('/api/auth/login').send(body);

    expect(res.statusCode).toBe(400);
  });
});