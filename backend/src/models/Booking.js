const mongoose = require('mongoose');

const BOOKING_STATUSES = ['confirmed', 'cancelled'];

const bookingSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
    tickets: { type: Number, required: true, min: 1 },
    // Ticket price at the time of booking x tickets. Stored, not recalculated,
    // so later price changes never alter an existing booking.
    totalPrice: { type: Number, required: true, min: 0 },
    bookedAt: { type: Date, required: true, default: Date.now },
    status: { type: String, enum: BOOKING_STATUSES, default: 'confirmed' },
  },
  { timestamps: true }
);

// Speeds up "my bookings" lookups.
bookingSchema.index({ user: 1, bookedAt: -1 });

// Expose "id" instead of Mongo's "_id" / "__v" in API responses.
bookingSchema.set('toJSON', {
  transform: (doc, ret) => {
    ret.id = ret._id;
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model('Booking', bookingSchema);