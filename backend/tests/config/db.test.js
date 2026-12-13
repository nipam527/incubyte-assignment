const mongoose = require('mongoose');
const connectDB = require('../../src/config/db');

afterEach(() => jest.restoreAllMocks());
afterAll(async () => {
  await mongoose.connection.close();
});

describe('connectDB', () => {
  it('rejects when the URI is not a valid MongoDB connection string', async () => {
    await expect(connectDB('not-a-mongodb-uri')).rejects.toThrow();
  });

  it('opens a connection and logs success', async () => {
    const log = jest.spyOn(console, 'log').mockImplementation(() => {});

    await connectDB(process.env.MONGO_URI_TEST);

    expect(mongoose.connection.readyState).toBe(1); // 1 = connected
    expect(log).toHaveBeenCalledWith('MongoDB connected');
  });
});