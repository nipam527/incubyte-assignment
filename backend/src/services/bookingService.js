const Event = require('../models/Event');
const Booking = require('../models/Booking');
const AppError = require('../utils/AppError');
const assertValidObjectId = require('../utils/assertValidObjectId');

const assertValidTicketCount = (tickets) => {
  if (!Number.isInteger(tickets) || tickets < 1) {
    throw new AppError('Tickets must be a whole number of at least 1', 400);
  }
};

// Avoids floating point artefacts such as 99.99 * 3 = 299.96999999999997.
const roundToCents = (amount) => Math.round(amount * 100) / 100;

// Called only when the atomic seat update matched nothing. Works out WHY,
// so the client gets an accurate error.
const explainFailedBooking = async (eventId) => {
  const event = await Event.findById(eventId);

  if (!event) return new AppError('Event not found', 404);
  if (event.date <= new Date()) {
    return new AppError('This event has already started', 400);
  }
  return new AppError(
    `Not enough seats available (${event.seatsAvailable} left)`,
    400
  );
};

const bookTickets = async ({ userId, eventId, tickets }) => {
  assertValidObjectId(eventId, 'event id');
  assertValidTicketCount(tickets);

  // ONE atomic operation: take the seats only if the event is still in the
  // future AND enough seats remain. Two people racing for the last seat
  // cannot both pass this filter.
  const event = await Event.findOneAndUpdate(
    {
      _id: eventId,
      date: { $gt: new Date() },
      seatsAvailable: { $gte: tickets },
    },
    { $inc: { seatsAvailable: -tickets } },
    { new: true }
  );

  if (!event) {
    throw await explainFailedBooking(eventId);
  }

  try {
    return await Booking.create({
      user: userId,
      event: event._id,
      tickets,
      totalPrice: roundToCents(event.price * tickets),
    });
  } catch (err) {
    // The seats were taken but the booking could not be saved: give them
    // back so seats are never lost.
    await Event.updateOne({ _id: event._id }, { $inc: { seatsAvailable: tickets } });
    throw err;
  }
};

module.exports = { bookTickets };