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

// A booking can be cancelled only while it is confirmed AND its event has
// not started. The server decides this so the UI never has to guess.
const isCancellable = (booking, event, now = new Date()) =>
  booking.status === 'confirmed' && Boolean(event) && event.date > now;

// Shapes a booking (with its populated event) for the API response.
// "event" is null when the event was deleted after the booking was made.
const toBookingView = (booking, now) => {
  const { event } = booking;

  return {
    id: booking.id,
    user: booking.user.toString(),
    tickets: booking.tickets,
    totalPrice: booking.totalPrice,
    bookedAt: booking.bookedAt,
    status: booking.status,
    event: event
      ? {
          id: event.id,
          code: event.code,
          name: event.name,
          venue: event.venue,
          category: event.category,
          date: event.date,
          price: event.price,
        }
      : null,
    canCancel: isCancellable(booking, event, now),
  };
};

// All bookings of one user, newest first, each with its event details.
const listMyBookings = async (userId) => {
  const bookings = await Booking.find({ user: userId })
    .sort({ bookedAt: -1 })
    .populate('event');

  const now = new Date();
  return bookings.map((booking) => toBookingView(booking, now));
};

const ALREADY_CANCELLED_MESSAGE = 'Booking is already cancelled';

// Cancels a booking and returns its tickets to the event's seats.
const cancelBooking = async ({ userId, bookingId }) => {
  assertValidObjectId(bookingId, 'booking id');

  const booking = await Booking.findById(bookingId);
  if (!booking) {
    throw new AppError('Booking not found', 404);
  }

  // Only the person who made the booking may cancel it (even admins may not).
  if (booking.user.toString() !== userId) {
    throw new AppError('You can only cancel your own bookings', 403);
  }

  if (booking.status === 'cancelled') {
    throw new AppError(ALREADY_CANCELLED_MESSAGE, 409);
  }

  const event = await Event.findById(booking.event);
  if (!event) {
    throw new AppError('Event not found', 404);
  }
  if (event.date <= new Date()) {
    throw new AppError('This event has already started', 400);
  }

  // ONE atomic flip: only a booking that is still "confirmed" matches.
  // If two cancels race, exactly one wins; the other gets null here.
  const cancelled = await Booking.findOneAndUpdate(
    { _id: booking._id, status: 'confirmed' },
    { status: 'cancelled' },
    { new: true }
  );
  if (!cancelled) {
    throw new AppError(ALREADY_CANCELLED_MESSAGE, 409);
  }

  // Only the winner of the flip reaches this line, so the seats are
  // returned exactly once.
  try {
    await Event.updateOne(
      { _id: event._id },
      { $inc: { seatsAvailable: booking.tickets } }
    );
  } catch (err) {
    // Seats could not be returned: undo the cancellation so the booking
    // and the seat count never disagree.
    await Booking.updateOne({ _id: booking._id }, { status: 'confirmed' });
    throw err;
  }

  return cancelled;
};

module.exports = { bookTickets, listMyBookings, cancelBooking };