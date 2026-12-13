const express = require('express');
const eventController = require('../controllers/eventController');
const { authenticate, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// Any logged-in user can browse events.
router.get('/', authenticate, eventController.listEvents);

// Order matters: first prove who you are, then check you are an admin.
router.post('/', authenticate, requireAdmin, eventController.createEvent);

module.exports = router;