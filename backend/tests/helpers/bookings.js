const Booking = require('../../src/models/Booking');

// Inserts a booking straight into the DB. Pass the user and event
// documents; any booking field can be overridden.
const createBooking = async ({ user, event, tickets = 1, ...overrides }) =>
  Booking.create({
    user: user._id,
    event: event._id,
    tickets,
    totalPrice: event.price * tickets,
    ...overrides,
  });

module.exports = { createBooking };