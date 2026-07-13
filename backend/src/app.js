const path = require('path');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const apicache = require('apicache');

const logger = require('./utils/logger');
if (process.env.NODE_ENV !== 'test') {
  console.log = (...args) => logger.info(args.map(a => typeof a === 'object' ? JSON.stringify(a) : a).join(' '));
  console.warn = (...args) => logger.warn(args.map(a => typeof a === 'object' ? JSON.stringify(a) : a).join(' '));
  console.error = (...args) => logger.error(args.map(a => typeof a === 'object' ? JSON.stringify(a) : a).join(' '));
}

const { prisma } = require('./config/database');
const errorHandler = require('./middleware/errorHandler');
const { sanitizeRequest, securityHeaders } = require('./middleware/security');
const { authLimiter, chatLimiter } = require('./middleware/rateLimit');

const authRoutes = require('./routes/auth');
const { protect } = require('./middleware/auth');
const authController = require('./controllers/authController');
const driverRoutes = require('./routes/drivers');
const ownerRoutes = require('./routes/owners');
const bookingRoutes = require('./routes/bookings');
const adminRoutes = require('./routes/admin');
const walletRoutes = require('./routes/wallet');
const chatRoutes = require('./routes/chat');
const paymentRoutes = require('./routes/payment');

function createApp() {
  const app = express();
  app.disable('x-powered-by');

  const allowedOrigins = (process.env.CLIENT_URLS || process.env.CLIENT_URL || 'http://localhost:5173,http://localhost:3000')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.use(helmet());
  app.use(securityHeaders);
  app.use(
    cors((req, callback) => {
      const requestPath = req.path || req.originalUrl || '';
      const allowNoOrigin = requestPath.startsWith('/api/health');

      callback(null, {
        origin(origin, originCallback) {
          // Allow same-server requests (supertest, server-to-server, mobile native)
          if (!origin) {
            if (
              allowNoOrigin ||
              process.env.NODE_ENV === 'development' ||
              process.env.NODE_ENV === 'test'
            ) {
              return originCallback(null, true);
            }
            return originCallback(new Error('CORS policy blocked requests without an origin'));
          }

          if (allowedOrigins.includes(origin)) {
            return originCallback(null, true);
          }

          if (allowNoOrigin) {
            return originCallback(null, true);
          }

          return originCallback(new Error('CORS policy blocked this origin'));
        },
        credentials: true,
      });
    })
  );

  const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: 'Too many requests, please try again later' },
    skip: (req) => req.path.startsWith('/api/health'),
  });

  app.use('/api/', limiter);
  app.use(express.json({ limit: '10kb' }));
  app.use(express.urlencoded({ extended: true, limit: '10kb' }));
  app.use(sanitizeRequest);

  // Add legacy mongo _id compatibility mapping middleware
  app.use((req, res, next) => {
    const originalJson = res.json;
    res.json = function (body) {
      const addLegacyIdSupport = (obj) => {
        if (obj === null || obj === undefined) return obj;
        if (Array.isArray(obj)) return obj.map(addLegacyIdSupport);
        if (typeof obj === 'object') {
          if (obj.id !== undefined && obj._id === undefined) {
            obj._id = obj.id;
          }
          for (const key in obj) {
            if (Object.prototype.hasOwnProperty.call(obj, key)) {
              obj[key] = addLegacyIdSupport(obj[key]);
            }
          }
        }
        return obj;
      };
      const processed = addLegacyIdSupport(body);
      return originalJson.call(this, processed);
    };
    next();
  });

  app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

  if (process.env.NODE_ENV === 'development') {
    app.use(morgan('dev'));
  }

  app.use('/api/auth', authLimiter, authRoutes);
  app.post('/api/notifications/devices', protect, authController.registerDeviceToken);
  
  // Cache public endpoints to reduce DB load (configured per-route in drivers.js)
  app.use('/api/drivers', driverRoutes);
  app.use('/api/owners', ownerRoutes);
  app.use('/api/bookings', bookingRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/wallet', walletRoutes);
  app.use('/api/chat', chatLimiter, chatRoutes);
  app.use('/api/payment', paymentRoutes);

  app.get('/api/health', async (_req, res) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      return res.json({ status: 'ok', timestamp: new Date(), db: 'connected' });
    } catch (_err) {
      return res.status(503).json({ status: 'degraded', timestamp: new Date(), db: 'disconnected' });
    }
  });

  app.use((_req, res) => {
    res.status(404).json({ success: false, message: 'Route not found' });
  });

  app.use(errorHandler);
  return app;
}

module.exports = { createApp };
