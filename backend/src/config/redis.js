'use strict';

const logger = require('./logger');

let redisClient = null;

const initRedis = async () => {
  const redisUrl = process.env.REDIS_URL;
  if (!redisUrl) {
    logger.warn('REDIS_URL not configured. Running without Redis cache layer.');
    return null;
  }

  try {
    const { createClient } = require('redis');
    const isTls = redisUrl.startsWith('rediss://');
    redisClient = createClient({
      url: redisUrl,
      socket: isTls ? { tls: true, rejectUnauthorized: false, connectTimeout: 10000 } : { connectTimeout: 10000 },
    });



    redisClient.on('error', (err) => {
      logger.error('Redis client error:', { error: err.message });
    });

    redisClient.on('connect', () => {
      logger.info('Redis client connected successfully.');
    });

    await redisClient.connect();
    return redisClient;
  } catch (err) {
    logger.warn('Redis initialization skipped or failed:', { error: err.message });
    redisClient = null;
    return null;
  }
};

const getRedisClient = () => redisClient;

const closeRedis = async () => {
  if (redisClient && redisClient.isOpen) {
    await redisClient.disconnect();
    logger.info('Redis client disconnected gracefully.');
  }
};

module.exports = { initRedis, getRedisClient, closeRedis };
