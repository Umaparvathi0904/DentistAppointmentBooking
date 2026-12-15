const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const cookieParser = require('cookie-parser');
const mongoose = require('mongoose');

const dentistRoutes = require('./routes/dentistRoutes');
const appointmentRoutes = require('./routes/appointmentRoutes');
const authRoutes = require('./routes/authRoutes');
const patientRoutes = require('./routes/patientRoutes');
const { sanitizeRequest } = require('./middleware/sanitizeMiddleware');
const { requireStaffAuth } = require('./middleware/authMiddleware');
const { notFoundHandler, errorHandler } = require('./middleware/errorMiddleware');
const AppError = require('./utils/AppError');

const app = express();

// Trust proxy headers when deployed behind Render/Vercel reverse proxies
app.set('trust proxy', 1);

// HTTP security headers
app.use(helmet());

// Strict CORS policy based on configured frontend origin(s)
const allowedOrigins = (process.env.FRONTEND_URL || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      // Allow requests without Origin header (server health checks, curl, etc.)
      if (!origin) {
        return callback(null, true);
      }

      if (allowedOrigins.length > 0) {
        if (allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(new AppError('Origin not allowed by CORS policy.', 403, 'CORS_FORBIDDEN'));
      }

      // In non-production without explicit FRONTEND_URL, allow standard Vite dev origins
      if (process.env.NODE_ENV !== 'production') {
        const devOrigins = ['http://localhost:5173', 'http://127.0.0.1:5173'];
        if (devOrigins.includes(origin)) {
          return callback(null, true);
        }
      }

      return callback(new AppError('Origin not allowed by CORS policy.', 403, 'CORS_FORBIDDEN'));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'OPTIONS'],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'x-staff-key',
      'x-clinic-client',
      'x-requested-with',
    ],
  })
);

// General API rate limiter
app.use(
  '/api',
  rateLimit({
    windowMs: 1 * 60 * 1000,
    max: 120,
    standardHeaders: true,
    legacyHeaders: false,
    skip: () => process.env.NODE_ENV === 'test',
    message: {
      success: false,
      code: 'RATE_LIMITED',
      message: 'Too many requests. Please slow down and try again.',
    },
  })
);

app.use(express.json({ limit: '16kb' }));
app.use(cookieParser());
app.use(sanitizeRequest);

// Health check endpoint for Render & uptime monitoring
app.get('/api/health', (_req, res) => {
  const dbReady = mongoose.connection.readyState === 1;
  res.status(200).json({
    success: true,
    status: 'ok',
    database: dbReady ? 'connected' : 'disconnected',
    timezone: process.env.CLINIC_TIMEZONE || 'Asia/Kolkata',
    timestamp: new Date().toISOString(),
  });
});

// Receptionist auth verification helper (never leaks keys)
app.get('/api/staff/verify', requireStaffAuth, (req, res) => {
  res.status(200).json({
    success: true,
    role: req.staff.role,
    authMode: req.staff.authMode,
  });
});

// Primary REST API routes
app.use('/api/auth', authRoutes);
app.use('/api/users', patientRoutes);
app.use('/api/dentists', dentistRoutes);
app.use('/api/appointments', appointmentRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
