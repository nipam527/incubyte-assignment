const eventService = require('../services/eventService');

const createEvent = async (req, res) => {
  const event = await eventService.createEvent(req.body);
  res.status(201).json({ event });
};

const listEvents = async (req, res) => {
  const events = await eventService.listUpcomingEvents();
  res.status(200).json({ events });
};

const searchEvents = async (req, res) => {
  const events = await eventService.searchEvents(req.query);
  res.status(200).json({ events });
};

const updateEvent = async (req, res) => {
  const event = await eventService.updateEvent(req.params.id, req.body);
  res.status(200).json({ event });
};

module.exports = { createEvent, listEvents, searchEvents, updateEvent };