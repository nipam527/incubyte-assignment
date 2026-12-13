require('dotenv').config({ quiet: true });
const mongoose = require('mongoose');
const connectDB = require('../src/config/db');
const Event = require('../src/models/Event');

// A date `days` from now at the given hour, so the samples are always upcoming.
const daysFromNow = (days, hour) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  date.setHours(hour, 0, 0, 0);
  return date;
};

// A mix of categories, prices and seat counts, including a sold-out event
// and two with only a few seats left, to exercise every state of the UI.
const SAMPLE_EVENTS = [
  { code: 'ROCK-NIGHT', name: 'Rock Night Live', venue: 'Sabarmati Riverfront', category: 'concert', days: 12, hour: 20, price: 799, seatsAvailable: 120 },
  { code: 'JAZZ-EVE', name: 'Jazz Under the Stars', venue: 'Blue Note Lounge', category: 'concert', days: 5, hour: 19, price: 1200, seatsAvailable: 6 },
  { code: 'DEVCON-27', name: 'DevCon 2027', venue: 'Convention Centre', category: 'conference', days: 30, hour: 9, price: 2500, seatsAvailable: 300 },
  { code: 'AI-SUMMIT', name: 'AI Builders Summit', venue: 'Tech Park Auditorium', category: 'conference', days: 45, hour: 10, price: 1800, seatsAvailable: 0 },
  { code: 'DERBY-1', name: 'City Derby Football Final', venue: 'Riverfront Stadium', category: 'sports', days: 9, hour: 18, price: 450, seatsAvailable: 5000 },
  { code: 'CRICKET-T20', name: 'T20 Charity Cup', venue: 'City Cricket Ground', category: 'sports', days: 21, hour: 15, price: 350, seatsAvailable: 3 },
  { code: 'HAMLET-27', name: 'Hamlet: A Modern Take', venue: 'Town Hall Theatre', category: 'theatre', days: 7, hour: 18, price: 600, seatsAvailable: 80 },
  { code: 'IMPROV-FREE', name: 'Open Mic Improv Night', venue: 'Community Hall', category: 'theatre', days: 3, hour: 17, price: 0, seatsAvailable: 40 },
];

const seedEvents = async () => {
  await connectDB(process.env.MONGO_URI);

  let inserted = 0;
  for (const { days, hour, ...fields } of SAMPLE_EVENTS) {
    // $setOnInsert: events that already exist are left untouched, so running
    // this twice never resets seats that bookings have already used.
    const result = await Event.updateOne(
      { code: fields.code },
      { $setOnInsert: { ...fields, date: daysFromNow(days, hour) } },
      { upsert: true }
    );
    inserted += result.upsertedCount;
  }

  console.log(`Sample events added: ${inserted} (skipped ${SAMPLE_EVENTS.length - inserted} that already existed)`);
  await mongoose.connection.close();
};

seedEvents().catch((err) => {
  console.error(err.message);
  process.exit(1);
});