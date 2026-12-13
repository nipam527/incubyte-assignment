const eventService = require('../services/eventService');

const createEvent = async (req, res) => {
  const event = await eventService.createEvent(req.body);
  res.status(201).json({ event });
};

module.exports = { createEvent };