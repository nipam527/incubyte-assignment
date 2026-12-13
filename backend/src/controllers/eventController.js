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

const deleteEvent = async (req, res) => {
  await eventService.deleteEvent(req.params.id);
  res.status(200).json({ message: 'Event deleted' });
};

const addSeats = async (req, res) => {
  const event = await eventService.addSeats(req.params.id, req.body.seats);
  res.status(200).json({ event });
};

module.exports = {
  createEvent,
  listEvents,
  searchEvents,
  updateEvent,
  deleteEvent,
  addSeats,
};