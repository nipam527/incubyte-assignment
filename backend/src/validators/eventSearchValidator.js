const AppError = require('../utils/AppError');
const { EVENT_CATEGORIES } = require('../constants/eventCategories');

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

// Reads one query parameter as trimmed text. A repeated parameter
// (?name=a&name=b) arrives as an array and is rejected.
const readText = (query, key) => {
  const value = query[key];
  if (value === undefined) return undefined;
  if (typeof value !== 'string') {
    throw new AppError(`${key} must be a single value`, 400);
  }
  const trimmed = value.trim();
  return trimmed === '' ? undefined : trimmed;
};

const readCategory = (query) => {
  const raw = readText(query, 'category');
  if (raw === undefined) return undefined;

  const category = raw.toLowerCase();
  if (!EVENT_CATEGORIES.includes(category)) {
    throw new AppError(
      `Category must be one of: ${EVENT_CATEGORIES.join(', ')}`,
      400
    );
  }
  return category;
};

// A date-only value for the END of a range ("2027-01-10") means the whole
// day, so we move it to 23:59:59.999 UTC.
const readDate = (query, key, { endOfDay = false } = {}) => {
  const raw = readText(query, key);
  if (raw === undefined) return undefined;

  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) {
    throw new AppError(`${key} must be a valid date`, 400);
  }
  if (endOfDay && DATE_ONLY.test(raw)) {
    date.setUTCHours(23, 59, 59, 999);
  }
  return date;
};

const readPrice = (query, key) => {
  const raw = readText(query, key);
  if (raw === undefined) return undefined;

  const price = Number(raw);
  if (!Number.isFinite(price) || price < 0) {
    throw new AppError(`${key} must be a number of 0 or more`, 400);
  }
  return price;
};

// Turns the raw query string into a clean "criteria" object.
// Fields the client did not send are undefined.
const parseSearchCriteria = (query) => {
  const criteria = {
    name: readText(query, 'name'),
    venue: readText(query, 'venue'),
    category: readCategory(query),
    startDate: readDate(query, 'startDate'),
    endDate: readDate(query, 'endDate', { endOfDay: true }),
    minPrice: readPrice(query, 'minPrice'),
    maxPrice: readPrice(query, 'maxPrice'),
  };

  if (criteria.startDate && criteria.endDate && criteria.startDate > criteria.endDate) {
    throw new AppError('Start date must not be after end date', 400);
  }
  if (
    criteria.minPrice !== undefined &&
    criteria.maxPrice !== undefined &&
    criteria.minPrice > criteria.maxPrice
  ) {
    throw new AppError('minPrice must not be greater than maxPrice', 400);
  }

  return criteria;
};

module.exports = { parseSearchCriteria };