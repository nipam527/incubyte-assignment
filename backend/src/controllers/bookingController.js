const bookingService = require('../services/bookingService');

const bookTickets = async (req, res) => {
  const booking = await bookingService.bookTickets({
    userId: req.user.id,
    eventId: req.params.id,
    tickets: req.body.tickets,
  });
  res.status(201).json({ booking });
};

module.exports = { bookTickets };