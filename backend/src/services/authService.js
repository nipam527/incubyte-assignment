const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AppError = require('../utils/AppError');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 6;
const SALT_ROUNDS = 10;

// Checks the input and throws a 400 AppError describing the first problem.
const validateRegistration = ({ name, email, password }) => {
  if (!name || !name.trim()) {
    throw new AppError('Name is required', 400);
  }
  if (!email || !EMAIL_REGEX.test(email)) {
    throw new AppError('A valid email is required', 400);
  }
  if (!password || password.length < MIN_PASSWORD_LENGTH) {
    throw new AppError(
      `Password must be at least ${MIN_PASSWORD_LENGTH} characters`,
      400
    );
  }
};

// Signs a token carrying just enough to authorise later requests.
const generateToken = (user) =>
  jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '1d',
  });

const register = async (input) => {
  validateRegistration(input);

  const { name, email, password } = input;

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    throw new AppError('Email already registered', 409);
  }

  const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

  // Role is NOT taken from the request: public sign-up can only create
  // normal users. Admins are created separately (seed script).
  return User.create({ name, email, password: hashedPassword });
};

const login = async ({ email, password }) => {
  // typeof checks stop objects like { "$gt": "" } reaching the query
  // (NoSQL injection).
  if (
    typeof email !== 'string' ||
    typeof password !== 'string' ||
    !email ||
    !password
  ) {
    throw new AppError('Email and password are required', 400);
  }

  const user = await User.findOne({ email: email.toLowerCase() });
  const passwordMatches = user && (await bcrypt.compare(password, user.password));

  // One message for both cases, so attackers can't tell which emails exist.
  if (!passwordMatches) {
    throw new AppError('Invalid email or password', 401);
  }

  return { user, token: generateToken(user) };
};

module.exports = { register, login };