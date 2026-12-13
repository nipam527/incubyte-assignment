const AppError = require('../utils/AppError');
const { EVENT_CATEGORIES } = require('../constants/eventCategories');

const isNonEmptyString = (value) =>
  typeof value === 'string' && value.trim().length > 0;

const parseDate = (value) => {
  if (typeof value !== 'string' && typeof value !== 'number') return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

// Validates the fields that describe an event (everything except seats)
// and returns a CLEAN object with only those fields. Used by both create
// and update. Anything else the client sends is dropped, which prevents
// mass-assignment (e.g. someone sending their own "_id").
const validateEventDetails = (input) => {
  const { code, name, venue, category, date, price } = input;

  if (!isNonEmptyString(code)) throw new AppError('Event code is required', 400);
  if (!isNonEmptyString(name)) throw new AppError('Event name is required', 400);
  if (!isNonEmptyString(venue)) throw new AppError('Venue is required', 400);

  if (
    typeof category !== 'string' ||
    !EVENT_CATEGORIES.includes(category.toLowerCase())
  ) {
    throw new AppError(
      `Category must be one of: ${EVENT_CATEGORIES.join(', ')}`,
      400
    );
  }

  const parsedDate = parseDate(date);
  if (!parsedDate) throw new AppError('A valid event date and time is required', 400);

  if (typeof price !== 'number' || !Number.isFinite(price) || price < 0) {
    throw new AppError('Price must be a number of 0 or more', 400);
  }

  return {
    code: code.trim().toUpperCase(),
    name: name.trim(),
    venue: venue.trim(),
    category: category.toLowerCase(),
    date: parsedDate,
    price,
  };
};

// Creating an event also needs its starting number of seats.
const validateEventInput = (input) => {
  const details = validateEventDetails(input);

  const { seatsAvailable } = input;
  if (!Number.isInteger(seatsAvailable) || seatsAvailable < 0) {
    throw new AppError('Seats available must be a whole number of 0 or more', 400);
  }

  return { ...details, seatsAvailable };
};

module.exports = { validateEventDetails, validateEventInput };