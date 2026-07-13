const jwt = require('jsonwebtoken');

const ACCESS_EXPIRES  = process.env.JWT_ACCESS_EXPIRES  || '15m';
const REFRESH_EXPIRES = process.env.JWT_REFRESH_EXPIRES || '30d';
const JWT_SECRET      = process.env.JWT_SECRET || 'replace-with-secure-secret';

/** Signs a short-lived access token (15 min default). */
function generateAccessToken(userId) {
  return jwt.sign({ id: userId, sub: userId, type: 'access' }, JWT_SECRET, { expiresIn: ACCESS_EXPIRES });
}

/** Signs a long-lived refresh token (30 days default). */
function generateRefreshToken(userId) {
  return jwt.sign({ id: userId, sub: userId, type: 'refresh' }, JWT_SECRET, { expiresIn: REFRESH_EXPIRES });
}

/** Verifies an access token – throws if invalid or wrong type. */
function verifyAccessToken(token) {
  const payload = jwt.verify(token, JWT_SECRET);
  if (payload.type !== 'access') throw new Error('Invalid token type');
  return payload;
}

/** Verifies a refresh token – throws if invalid or wrong type. */
function verifyRefreshToken(token) {
  const payload = jwt.verify(token, JWT_SECRET);
  if (payload.type !== 'refresh') throw new Error('Invalid token type');
  return payload;
}

module.exports = { generateAccessToken, generateRefreshToken, verifyAccessToken, verifyRefreshToken };
