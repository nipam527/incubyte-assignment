const Event = require('../../src/models/Event');

let counter = 0;

const daysFromNow = (days) =>
  new Date(Date.now() + days * 24 * 60 * 60 * 1000);

// Inserts an event straight into the DB with sensible defaults.
// Any field can be overridden, e.g. createEvent({ date: daysFromNow(-1) }).
const createEvent = async (overrides = {}) => {
  counter += 1;
  return Event.create({
    code: `EVT-${counter}`,
    name: `Event ${counter}`,
    venue: 'Test Arena',
    category: 'concert',
    date: daysFromNow(10),
    price: 500,
    seatsAvailable: 100,
    ...overrides,
  });
};

module.exports = { createEvent, daysFromNow };