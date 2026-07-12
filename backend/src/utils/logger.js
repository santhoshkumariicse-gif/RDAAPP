/**
 * Winston logger with daily file rotation.
 *
 * - Logs to /logs/app-YYYY-MM-DD.log (all levels, 14-day retention)
 * - Logs to /logs/error-YYYY-MM-DD.log (error only, 30-day retention)
 * - Logs to console in non-production environments
 */
'use strict';

const { createLogger, format, transports } = require('winston');
const DailyRotateFile = require('winston-daily-rotate-file');
const path = require('path');

const logDir = path.join(__dirname, '../../logs');

const jsonFormat = format.combine(
  format.timestamp(),
  format.errors({ stack: true }),
  format.json()
);

const consoleFormat = format.combine(
  format.colorize(),
  format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  format.printf(function (info) {
    const extra = Object.keys(info).filter(k => !['timestamp','level','message'].includes(k)).length
      ? ' ' + JSON.stringify(Object.fromEntries(Object.entries(info).filter(([k]) => !['timestamp','level','message'].includes(k))))
      : '';
    return info.timestamp + ' [' + info.level + ']: ' + info.message + extra;
  })
);

const logger = createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: jsonFormat,
  transports: [
    new DailyRotateFile({
      dirname: logDir,
      filename: 'app-%DATE%.log',
      datePattern: 'YYYY-MM-DD',
      maxFiles: '14d',
      zippedArchive: true,
    }),
    new DailyRotateFile({
      dirname: logDir,
      filename: 'error-%DATE%.log',
      datePattern: 'YYYY-MM-DD',
      level: 'error',
      maxFiles: '30d',
      zippedArchive: true,
    }),
  ],
});

if (process.env.NODE_ENV !== 'production') {
  logger.add(new transports.Console({ format: consoleFormat }));
}

module.exports = logger;
