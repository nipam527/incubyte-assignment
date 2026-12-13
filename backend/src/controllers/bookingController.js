const bookingService = require('../services/bookingService');

const bookTickets = async (req, res) => {
  const booking = await bookingService.bookTickets({
    userId: req.user.id,
    eventId: req.params.id,
    tickets: req.body.tickets,
  });
  res.status(201).json({ booking });
};

const listMyBookings = async (req, res) => {
  const bookings = await bookingService.listMyBookings(req.user.id);
  res.status(200).json({ bookings });
};

const cancelBooking = async (req, res) => {
  const booking = await bookingService.cancelBooking({
    userId: req.user.id,
    bookingId: req.params.id,
  });
  res.status(200).json({ booking });
};

module.exports = { bookTickets, listMyBookings, cancelBooking };