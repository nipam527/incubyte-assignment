const jwt = require('jsonwebtoken');
const { authenticate, requireAdmin } = require('../../src/middleware/auth');

const tokenFor = (payload, options) =>
  jwt.sign(payload, process.env.JWT_SECRET, options);

const reqWith = (authorization) => ({
  headers: authorization ? { authorization } : {},
});

describe('authenticate', () => {
  it('rejects a request with no Authorization header (401)', () => {
    const next = jest.fn();
    authenticate(reqWith(), {}, next);

    expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 401 }));
  });

  it('rejects a header that is not a Bearer token (401)', () => {
    const next = jest.fn();
    authenticate(reqWith('Basic abc123'), {}, next);

    expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 401 }));
  });

  it('rejects a token signed with the wrong secret (401)', () => {
    const forged = jwt.sign({ id: '1', role: 'admin' }, 'some-other-secret');
    const next = jest.fn();
    authenticate(reqWith(`Bearer ${forged}`), {}, next);

    expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 401 }));
  });

  it('rejects an expired token (401)', () => {
    const expired = tokenFor({ id: '1', role: 'user' }, { expiresIn: -10 });
    const next = jest.fn();
    authenticate(reqWith(`Bearer ${expired}`), {}, next);

    expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 401 }));
  });

  it('attaches req.user and continues for a valid token', () => {
    const token = tokenFor({ id: 'abc', role: 'admin' });
    const req = reqWith(`Bearer ${token}`);
    const next = jest.fn();

    authenticate(req, {}, next);

    expect(req.user).toEqual({ id: 'abc', role: 'admin' });
    expect(next).toHaveBeenCalledWith(); // no error argument
  });
});

describe('requireAdmin', () => {
  it('forbids a normal user (403)', () => {
    const next = jest.fn();
    requireAdmin({ user: { id: '1', role: 'user' } }, {}, next);

    expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 403 }));
  });

  it('forbids a request with no authenticated user (403)', () => {
    const next = jest.fn();
    requireAdmin({}, {}, next);

    expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 403 }));
  });

  it('allows an admin', () => {
    const next = jest.fn();
    requireAdmin({ user: { id: '1', role: 'admin' } }, {}, next);

    expect(next).toHaveBeenCalledWith();
  });
});