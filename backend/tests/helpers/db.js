require('dotenv').config({ quiet: true });
const mongoose = require('mongoose');

// Connect to the dedicated TEST database (never the dev one).
const connect = async () => {
  await mongoose.connect(process.env.MONGO_URI_TEST);
};

// Wipe every collection so each test starts clean.
const clear = async () => {
  const { collections } = mongoose.connection;
  await Promise.all(Object.values(collections).map((c) => c.deleteMany({})));
};

const close = async () => {
  await mongoose.connection.close();
};

module.exports = { connect, clear, close };