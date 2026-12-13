const authService = require('../services/authService');

// Controllers only translate HTTP <-> service calls.
const register = async (req, res) => {
  const user = await authService.register(req.body);
  res.status(201).json({ user });
};
const login = async (req, res) => {
  const { user, token } = await authService.login(req.body);
  res.status(200).json({ user, token });
};


module.exports = { register, login };