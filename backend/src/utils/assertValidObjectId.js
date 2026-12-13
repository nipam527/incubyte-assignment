const AppError = require('./AppError');

const OBJECT_ID_PATTERN = /^[0-9a-fA-F]{24}$/;

// Throws a 400 for ids that cannot be MongoDB ObjectIds, so a typo in the
// URL gives a clear error instead of a CastError (500) from the database.
const assertValidObjectId = (id, label = 'id') => {
  if (typeof id !== 'string' || !OBJECT_ID_PATTERN.test(id)) {
    throw new AppError(`Invalid ${label}`, 400);
  }
};

module.exports = assertValidObjectId;