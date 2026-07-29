const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '..', '.env') });

const { connectDB, prisma } = require('./config/database');
const { initRedis, closeRedis } = require('./config/redis');
const { validateEnvironment } = require('./config/env');
const { createApp } = require('./app');
const socketService = require('./services/socketService');

try {
  validateEnvironment();
} catch (err) {
  console.warn('Environment validation warning:', err.message);
}
connectDB();
initRedis();

const app = createApp();

// ─── Start server ─────────────────────────────────────────────────────────────
const PORT = Number(process.env.PORT || process.env.WEBSITES_PORT || 5000);
const server = app.listen(PORT, () => {
  console.log(`\n🚛  RDA API running on port ${PORT} [${process.env.NODE_ENV}]`);
});

// Initialize Socket.io
socketService.init(server);

const shutdown = async (signal) => {
  console.log(`Received ${signal}, shutting down gracefully...`);
  server.close(async () => {
    try {
      await closeRedis();
      await prisma.$disconnect();
    } catch (err) {
      console.error('Error during shutdown cleanup:', err.message);
    } finally {
      process.exit(0);
    }
  });
};

process.on('SIGINT', () => {
  shutdown('SIGINT').catch((err) => {
    console.error('Shutdown failed:', err.message);
    process.exit(1);
  });
});

process.on('SIGTERM', () => {
  shutdown('SIGTERM').catch((err) => {
    console.error('Shutdown failed:', err.message);
    process.exit(1);
  });
});

module.exports = app;
