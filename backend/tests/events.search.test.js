const request = require('supertest');
const app = require('../src/app');
const db = require('./helpers/db');
const { createUserWithToken } = require('./helpers/auth');
const { createEvent, daysFromNow } = require('./helpers/events');

beforeAll(db.connect);
afterEach(db.clear);
afterAll(db.close);

// Calls the search endpoint as a logged-in user and returns the response.
const search = async (query = {}) => {
  const { token } = await createUserWithToken('user');
  return request(app)
    .get('/api/events/search')
    .query(query)
    .set('Authorization', `Bearer ${token}`);
};

const namesOf = (res) => res.body.events.map((e) => e.name);

describe('GET /api/events/search', () => {
  it('rejects a request without a token (401)', async () => {
    const res = await request(app).get('/api/events/search');

    expect(res.statusCode).toBe(401);
  });

  it('returns all upcoming events, soonest first, when no filters are given', async () => {
    await createEvent({ name: 'Later', date: daysFromNow(20) });
    await createEvent({ name: 'Sooner', date: daysFromNow(3) });
    await createEvent({ name: 'Past', date: daysFromNow(-2) });

    const res = await search();

    expect(res.statusCode).toBe(200);
    expect(namesOf(res)).toEqual(['Sooner', 'Later']);
  });

  describe('name and venue', () => {
    it('matches part of the name, ignoring letter case', async () => {
      await createEvent({ name: 'Summer Rock Festival' });
      await createEvent({ name: 'Jazz Evening' });

      const res = await search({ name: 'rock' });

      expect(namesOf(res)).toEqual(['Summer Rock Festival']);
    });

    it('matches part of the venue, ignoring letter case', async () => {
      await createEvent({ name: 'A', venue: 'Sabarmati Riverfront' });
      await createEvent({ name: 'B', venue: 'Town Hall' });

      const res = await search({ venue: 'RIVER' });

      expect(namesOf(res)).toEqual(['A']);
    });

    it('treats special characters literally, not as a regex', async () => {
      await createEvent({ name: 'abc' });
      await createEvent({ name: 'a.c' });

      const res = await search({ name: 'a.c' });

      expect(namesOf(res)).toEqual(['a.c']);
    });
  });

  describe('category', () => {
    it('filters by category', async () => {
      await createEvent({ name: 'Gig', category: 'concert' });
      await createEvent({ name: 'Match', category: 'sports' });

      const res = await search({ category: 'sports' });

      expect(namesOf(res)).toEqual(['Match']);
    });

    it('rejects an unknown category with 400', async () => {
      const res = await search({ category: 'circus' });

      expect(res.statusCode).toBe(400);
      expect(res.body.error).toMatch(/category/i);
    });
  });

  describe('date range', () => {
    it('keeps only events on or after startDate', async () => {
      await createEvent({ name: 'Soon', date: daysFromNow(2) });
      await createEvent({ name: 'Far', date: daysFromNow(30) });

      const res = await search({ startDate: daysFromNow(10).toISOString() });

      expect(namesOf(res)).toEqual(['Far']);
    });

    it('keeps only events on or before endDate', async () => {
      await createEvent({ name: 'Soon', date: daysFromNow(2) });
      await createEvent({ name: 'Far', date: daysFromNow(30) });

      const res = await search({ endDate: daysFromNow(10).toISOString() });

      expect(namesOf(res)).toEqual(['Soon']);
    });

    it('treats a date-only endDate as the end of that day', async () => {
      const eventDate = daysFromNow(10);
      await createEvent({ name: 'Same Day', date: eventDate });

      const res = await search({ endDate: eventDate.toISOString().slice(0, 10) });

      expect(namesOf(res)).toEqual(['Same Day']);
    });

    it('never returns past events, even if startDate is in the past', async () => {
      await createEvent({ name: 'Past', date: daysFromNow(-5) });
      await createEvent({ name: 'Future', date: daysFromNow(5) });

      const res = await search({ startDate: daysFromNow(-30).toISOString() });

      expect(namesOf(res)).toEqual(['Future']);
    });

    it.each([
      ['startDate', { startDate: 'not-a-date' }],
      ['endDate', { endDate: 'tomorrow-ish' }],
    ])('rejects an invalid %s with 400', async (_label, query) => {
      const res = await search(query);

      expect(res.statusCode).toBe(400);
    });

    it('rejects a startDate that is after the endDate with 400', async () => {
      const res = await search({
        startDate: daysFromNow(20).toISOString(),
        endDate: daysFromNow(10).toISOString(),
      });

      expect(res.statusCode).toBe(400);
      expect(res.body.error).toMatch(/start date/i);
    });
  });

  describe('price range', () => {
    beforeEach(async () => {
      await createEvent({ name: 'Cheap', price: 100 });
      await createEvent({ name: 'Mid', price: 500 });
      await createEvent({ name: 'Pricey', price: 2000 });
    });

    it('filters by minPrice (inclusive)', async () => {
      const res = await search({ minPrice: 500 });

      expect(namesOf(res).sort()).toEqual(['Mid', 'Pricey']);
    });

    it('filters by maxPrice (inclusive)', async () => {
      const res = await search({ maxPrice: 500 });

      expect(namesOf(res).sort()).toEqual(['Cheap', 'Mid']);
    });

    it('filters by both minPrice and maxPrice', async () => {
      const res = await search({ minPrice: 200, maxPrice: 1000 });

      expect(namesOf(res)).toEqual(['Mid']);
    });

    it('treats a price of 0 as a real filter, not as "missing"', async () => {
      await createEvent({ name: 'Free', price: 0 });

      const res = await search({ maxPrice: 0 });

      expect(namesOf(res)).toEqual(['Free']);
    });

    it.each([
      ['non-numeric minPrice', { minPrice: 'cheap' }],
      ['negative maxPrice', { maxPrice: -1 }],
    ])('rejects %s with 400', async (_label, query) => {
      const res = await search(query);

      expect(res.statusCode).toBe(400);
    });

    it('rejects minPrice greater than maxPrice with 400', async () => {
      const res = await search({ minPrice: 900, maxPrice: 100 });

      expect(res.statusCode).toBe(400);
      expect(res.body.error).toMatch(/min/i);
    });
  });

  it('combines filters (all must match)', async () => {
    await createEvent({ name: 'Rock Night', category: 'concert', price: 400 });
    await createEvent({ name: 'Rock Quiz', category: 'conference', price: 400 });
    await createEvent({ name: 'Rock Gala', category: 'concert', price: 5000 });

    const res = await search({ name: 'rock', category: 'concert', maxPrice: 1000 });

    expect(namesOf(res)).toEqual(['Rock Night']);
  });

  it('rejects a repeated query parameter (array) with 400', async () => {
    const { token } = await createUserWithToken('user');

    const res = await request(app)
      .get('/api/events/search?name=a&name=b')
      .set('Authorization', `Bearer ${token}`);

    expect(res.statusCode).toBe(400);
  });
});