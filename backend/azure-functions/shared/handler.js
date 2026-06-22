const path = require('path');
const createHandler = require('azure-function-express').createHandler;

const ROOT = path.resolve(__dirname, '..');

let cachedHandler;

function getHandler() {
  if (cachedHandler) {
    return cachedHandler;
  }

  require('dotenv').config({ path: path.join(ROOT, '.env') });

  const { connectDB } = require(path.join(ROOT, 'src', 'config', 'database'));
  const { validateEnvironment } = require(path.join(ROOT, 'src', 'config', 'env'));
  const { createApp } = require(path.join(ROOT, 'src', 'app'));

  try {
    validateEnvironment();
  } catch (err) {
    console.warn('Environment validation warning:', err.message);
  }

  connectDB();
  cachedHandler = createHandler(createApp());
  return cachedHandler;
}

module.exports = { getHandler, ROOT };
