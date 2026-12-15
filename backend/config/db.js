const dns = require('dns');
const mongoose = require('mongoose');
const Dentist = require('../models/Dentist');
const Appointment = require('../models/Appointment');
const User = require('../models/User');

/**
 * On some Windows setups, Node's c-ares resolver defaults to loopback ['127.0.0.1'],
 * causing `querySrv ECONNREFUSED` for mongodb+srv:// Atlas URIs.
 * If only loopback DNS servers are detected, fall back to public resolvers.
 */
function ensureSrvDnsResolution(uri) {
  if (!uri.startsWith('mongodb+srv://')) {
    return;
  }
  const currentServers = dns.getServers();
  const hasOnlyLoopback =
    currentServers.length === 0 ||
    currentServers.every((ip) => ip === '127.0.0.1' || ip === '::1');

  if (hasOnlyLoopback) {
    dns.setServers(['8.8.8.8', '1.1.1.1']);
  }
}

/**
 * Connects to MongoDB Atlas using MONGODB_URI and ensures critical indexes
 * (including the partial unique index preventing double bookings) exist
 * before the API begins serving traffic.
 */
async function connectDB() {
  const rawUri = process.env.MONGODB_URI;
  const uri = rawUri ? rawUri.trim() : '';

  if (!uri) {
    throw new Error(
      'MONGODB_URI environment variable is missing. Configure your MongoDB Atlas connection string in backend/.env.'
    );
  }

  ensureSrvDnsResolution(uri);
  mongoose.set('strictQuery', true);

  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10000,
    socketTimeoutMS: 45000,
  });

  // Guarantee unique partial index and query indexes are built before accepting requests
  await Promise.all([
    Dentist.syncIndexes(),
    Appointment.syncIndexes(),
    User.syncIndexes(),
  ]);

  return mongoose.connection;
}

module.exports = { connectDB };
