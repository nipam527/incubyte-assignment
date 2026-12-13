const jwt = require('jsonwebtoken');
const User = require('../../src/models/User');

let counter = 0;

// Creates a user directly in the DB (bypassing registration) and returns
// the user together with a valid JWT. Handy for testing protected routes.
const createUserWithToken = async (role = 'user') => {
  counter += 1;
  const user = await User.create({
    name: `${role} tester`,
    email: `${role}${counter}@example.com`,
    password: 'placeholder-not-used-for-login',
    role,
  });

  const token = jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET);
  return { user, token };
};

module.exports = { createUserWithToken };