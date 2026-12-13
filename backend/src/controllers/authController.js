const authService = require('../services/authService');

// Controllers only translate HTTP <-> service calls.
const register = async (req, res) => {
  const user = await authService.register(req.body);
  res.status(201).json({ user });
};

module.exports = { register };