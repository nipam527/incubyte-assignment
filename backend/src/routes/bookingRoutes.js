const express = require('express');
const bookingController = require('../controllers/bookingController');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// The logged-in user's own bookings.
router.get('/me', authenticate, bookingController.listMyBookings);

// Cancel one of the logged-in user's bookings.
router.post('/:id/cancel', authenticate, bookingController.cancelBooking);

module.exports = router;