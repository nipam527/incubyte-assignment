const request = require('supertest');
const app = require('../src/app');
const User = require('../src/models/User');
const db = require('./helpers/db');

beforeAll(db.connect);
afterEach(db.clear);
afterAll(db.close);

const validUser = {
  name: 'Nipam',
  email: 'nipam@example.com',
  password: 'secret123',
};

describe('POST /api/auth/register', () => {
  it('creates a user and returns 201 without the password', async () => {
    const res = await request(app).post('/api/auth/register').send(validUser);

    expect(res.statusCode).toBe(201);
    expect(res.body.user).toMatchObject({
      name: 'Nipam',
      email: 'nipam@example.com',
      role: 'user',
    });
    expect(res.body.user.password).toBeUndefined();
  });

  it('stores a hashed password, not the plain text', async () => {
    await request(app).post('/api/auth/register').send(validUser);

    const saved = await User.findOne({ email: validUser.email });
    expect(saved.password).not.toBe(validUser.password);
  });

  it('always registers new users with the "user" role', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...validUser, role: 'admin' });

    expect(res.statusCode).toBe(201);
    expect(res.body.user.role).toBe('user');
  });

  it('rejects a duplicate email with 409', async () => {
    await request(app).post('/api/auth/register').send(validUser);
    const res = await request(app).post('/api/auth/register').send(validUser);

    expect(res.statusCode).toBe(409);
    expect(res.body.error).toMatch(/already registered/i);
  });

  it.each([
    ['name', { ...validUser, name: '' }],
    ['email', { ...validUser, email: 'not-an-email' }],
    ['password', { ...validUser, password: '123' }],
  ])('rejects an invalid %s with 400', async (_field, body) => {
    const res = await request(app).post('/api/auth/register').send(body);

    expect(res.statusCode).toBe(400);
    expect(res.body.error).toBeDefined();
  });
});