require('dotenv').config({ quiet: true });
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const connectDB = require('../src/config/db');
const User = require('../src/models/User');

const SALT_ROUNDS = 10;

// Creates an admin account from environment variables.
// Public registration can only create normal users, so this script is
// the only way to get an admin.
const seedAdmin = async () => {
  const { ADMIN_NAME = 'Admin', ADMIN_EMAIL, ADMIN_PASSWORD, MONGO_URI } = process.env;

  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
    throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD in .env first');
  }

  await connectDB(MONGO_URI);

  const email = ADMIN_EMAIL.toLowerCase();
  if (await User.exists({ email })) {
    console.log(`A user with ${email} already exists. Nothing to do.`);
  } else {
    const password = await bcrypt.hash(ADMIN_PASSWORD, SALT_ROUNDS);
    await User.create({ name: ADMIN_NAME, email, password, role: 'admin' });
    console.log(`Admin created: ${email}`);
  }

  await mongoose.connection.close();
};

seedAdmin().catch((err) => {
  console.error(err.message);
  process.exit(1);
});