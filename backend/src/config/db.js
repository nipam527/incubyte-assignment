const mongoose = require('mongoose');

// Opens the MongoDB connection. The URI is passed in so the same
// function can serve both the app and (if needed) other environments.
const connectDB = async (uri) => {
  await mongoose.connect(uri);
  console.log('MongoDB connected');
};

module.exports = connectDB;