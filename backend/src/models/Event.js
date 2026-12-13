const mongoose = require('mongoose');
const { EVENT_CATEGORIES } = require('../constants/eventCategories');

const eventSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      unique: true, // DB-level guarantee of the "unique event code" rule
      uppercase: true,
      trim: true,
    },
    name: { type: String, required: true, trim: true },
    venue: { type: String, required: true, trim: true },
    category: {
      type: String,
      required: true,
      enum: EVENT_CATEGORIES,
      lowercase: true,
    },
    date: { type: Date, required: true }, // date AND time of the event
    price: { type: Number, required: true, min: 0 },
    seatsAvailable: { type: Number, required: true, min: 0 },
  },
  { timestamps: true }
);

// Expose "id" instead of Mongo's "_id" / "__v" in API responses.
eventSchema.set('toJSON', {
  transform: (doc, ret) => {
    ret.id = ret._id;
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model('Event', eventSchema);