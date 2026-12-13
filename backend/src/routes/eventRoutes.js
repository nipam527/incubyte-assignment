const express = require('express');
const eventController = require('../controllers/eventController');
const bookingController = require('../controllers/bookingController');
const { authenticate, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// Any logged-in user can browse and search events.
router.get('/', authenticate, eventController.listEvents);

// Keep "/search" ABOVE any "/:id" route, otherwise Express would treat
// the word "search" as an event id.
router.get('/search', authenticate, eventController.searchEvents);

// Any logged-in user can book tickets.
router.post('/:id/book', authenticate, bookingController.bookTickets);

// Admin-only routes: first prove who you are, then check you are an admin.
router.post('/', authenticate, requireAdmin, eventController.createEvent);
router.post('/:id/add-seats', authenticate, requireAdmin, eventController.addSeats);
router.put('/:id', authenticate, requireAdmin, eventController.updateEvent);
router.delete('/:id', authenticate, requireAdmin, eventController.deleteEvent);

module.exports = router;