const Event = require('../models/Event');
const Booking = require('../models/Booking');
const AppError = require('../utils/AppError');
const escapeRegex = require('../utils/escapeRegex');
const assertValidObjectId = require('../utils/assertValidObjectId');
const {
  validateEventDetails,
  validateEventInput,
} = require('../validators/eventValidator');
const { parseSearchCriteria } = require('../validators/eventSearchValidator');

const DUPLICATE_CODE_MESSAGE = 'Event code already exists';
const MONGO_DUPLICATE_KEY = 11000;

const createEvent = async (input) => {
  const data = validateEventInput(input);

  // Friendly pre-check for the common case...
  if (await Event.exists({ code: data.code })) {
    throw new AppError(DUPLICATE_CODE_MESSAGE, 409);
  }

  try {
    return await Event.create(data);
  } catch (err) {
    // ...and the unique index as the safety net if two requests race.
    if (err.code === MONGO_DUPLICATE_KEY) {
      throw new AppError(DUPLICATE_CODE_MESSAGE, 409);
    }
    throw err;
  }
};

// Events that have not started yet, soonest first. Sold-out events are
// kept on purpose: the UI shows them with a disabled "Sold out" button.
const listUpcomingEvents = async () =>
  Event.find({ date: { $gt: new Date() } }).sort({ date: 1 });

// Case-insensitive "contains" match on a text field.
const containsText = (text) => ({
  $regex: escapeRegex(text),
  $options: 'i',
});

// Builds the MongoDB filter from validated criteria. Every filter that was
// supplied must match (AND). Past events are always excluded.
const buildSearchFilter = (criteria) => {
  const dateFilter = { $gt: new Date() };
  if (criteria.startDate) dateFilter.$gte = criteria.startDate;
  if (criteria.endDate) dateFilter.$lte = criteria.endDate;

  const filter = { date: dateFilter };

  if (criteria.name) filter.name = containsText(criteria.name);
  if (criteria.venue) filter.venue = containsText(criteria.venue);
  if (criteria.category) filter.category = criteria.category;

  // "!== undefined" (not a truthiness check) so a price of 0 still counts.
  const priceFilter = {};
  if (criteria.minPrice !== undefined) priceFilter.$gte = criteria.minPrice;
  if (criteria.maxPrice !== undefined) priceFilter.$lte = criteria.maxPrice;
  if (Object.keys(priceFilter).length > 0) filter.price = priceFilter;

  return filter;
};

const searchEvents = async (query) => {
  const criteria = parseSearchCriteria(query);
  return Event.find(buildSearchFilter(criteria)).sort({ date: 1 });
};

// Updates an event's details. Seats are deliberately NOT updatable here:
// they change only through bookings, cancellations and add-seats.
const updateEvent = async (id, input) => {
  assertValidObjectId(id, 'event id');
  const data = validateEventDetails(input);

  // The code must be unique among OTHER events; keeping its own code is fine.
  if (await Event.exists({ code: data.code, _id: { $ne: id } })) {
    throw new AppError(DUPLICATE_CODE_MESSAGE, 409);
  }

  let event;
  try {
    event = await Event.findByIdAndUpdate(id, data, {
      new: true, // return the updated document
      runValidators: true,
    });
  } catch (err) {
    if (err.code === MONGO_DUPLICATE_KEY) {
      throw new AppError(DUPLICATE_CODE_MESSAGE, 409);
    }
    throw err;
  }

  if (!event) {
    throw new AppError('Event not found', 404);
  }
  return event;
};

// Removes an event, unless people still hold confirmed tickets for it.
// Deleting such an event would silently take away tickets they paid for;
// the bookings must be cancelled first.
const deleteEvent = async (id) => {
  assertValidObjectId(id, 'event id');

  const hasConfirmedBookings = await Booking.exists({
    event: id,
    status: 'confirmed',
  });
  if (hasConfirmedBookings) {
    throw new AppError(
      'Cannot delete an event that has confirmed bookings. Cancel them first.',
      409
    );
  }

  const event = await Event.findByIdAndDelete(id);
  if (!event) {
    throw new AppError('Event not found', 404);
  }
};

// Adds seats to an event's current count. Uses a single atomic $inc, so two
// admins adding seats at the same moment can never overwrite each other.
const addSeats = async (id, seats) => {
  assertValidObjectId(id, 'event id');

  if (!Number.isInteger(seats) || seats < 1) {
    throw new AppError('Seats must be a whole number of at least 1', 400);
  }

  const event = await Event.findByIdAndUpdate(
    id,
    { $inc: { seatsAvailable: seats } },
    { new: true }
  );

  if (!event) {
    throw new AppError('Event not found', 404);
  }
  return event;
};

module.exports = {
  createEvent,
  listUpcomingEvents,
  searchEvents,
  updateEvent,
  deleteEvent,
  addSeats,
};