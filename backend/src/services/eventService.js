const Event = require('../models/Event');
const AppError = require('../utils/AppError');
const { validateEventInput } = require('../validators/eventValidator');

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

module.exports = { createEvent, listUpcomingEvents };