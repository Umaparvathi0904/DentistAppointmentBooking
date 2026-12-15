require('dotenv').config();
const { connectDB } = require('./config/db');
const app = require('./app');

const PORT = Number(process.env.PORT) || 5000;

async function startServer() {
  try {
    await connectDB();
    console.log('Connected to MongoDB Atlas and verified database indexes.');

    if (process.env.NODE_ENV === 'production' && !(process.env.STAFF_ACCESS_KEY || '').trim()) {
      console.warn(
        '[SECURITY WARNING] STAFF_ACCESS_KEY is not set in production. Receptionist endpoints will reject requests until configured.'
      );
    }

    const server = app.listen(PORT, () => {
      console.log(`Dental Clinic API running on port ${PORT} (${process.env.CLINIC_TIMEZONE || 'Asia/Kolkata'})`);
    });

    const shutdown = (signal) => {
      console.log(`Received ${signal}. Gracefully shutting down...`);
      server.close(() => {
        process.exit(0);
      });
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
}

startServer();
