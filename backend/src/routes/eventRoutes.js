const express = require('express');
const eventController = require('../controllers/eventController');
const { authenticate, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// Any logged-in user can browse and search events.
router.get('/', authenticate, eventController.listEvents);

// Keep "/search" ABOVE any "/:id" route added later, otherwise Express
// would treat the word "search" as an event id.
router.get('/search', authenticate, eventController.searchEvents);

// Order matters: first prove who you are, then check you are an admin.
router.post('/', authenticate, requireAdmin, eventController.createEvent);

module.exports = router;