const jwt = require('jsonwebtoken');
const jwksClient = require('jwks-rsa');
const { prisma } = require('../config/database');

let cachedJwksClient;

const getJwksClient = () => {
  if (cachedJwksClient) {
    return cachedJwksClient;
  }

  const tenantId = process.env.ENTRA_TENANT_ID || 'common';
  cachedJwksClient = jwksClient({
    jwksUri: `https://login.microsoftonline.com/${tenantId}/discovery/v2.0/keys`,
    cache: true,
    cacheMaxEntries: 5,
    cacheMaxAge: 10 * 60 * 1000,
    rateLimit: true,
    jwksRequestsPerMinute: 10,
  });
  return cachedJwksClient;
};

const getSigningKey = (header, callback) => {
  getJwksClient().getSigningKey(header.kid, (err, key) => {
    if (err) {
      callback(err);
      return;
    }
    callback(null, key.getPublicKey());
  });
};

const mapEntraRole = (claimsRole) => {
  const normalized = String(claimsRole || '').toLowerCase();
  if (normalized === 'admin') return 'admin';
  if (normalized === 'owner' || normalized === 'lorryowner') return 'owner';
  return 'driver';
};

const verifyEntraToken = (token) =>
  new Promise((resolve, reject) => {
    const tenantId = process.env.ENTRA_TENANT_ID || 'common';
    const audience = process.env.ENTRA_CLIENT_ID;
    if (!audience) {
      reject(new Error('ENTRA_CLIENT_ID is not configured'));
      return;
    }

    jwt.verify(
      token,
      getSigningKey,
      {
        algorithms: ['RS256'],
        audience,
        issuer: [
          `https://login.microsoftonline.com/${tenantId}/v2.0`,
          `https://sts.windows.net/${tenantId}/`,
        ],
      },
      (err, decoded) => {
        if (err) {
          reject(err);
          return;
        }
        resolve(decoded);
      }
    );
  });

const isLikelyEntraToken = (token) => {
  const decoded = jwt.decode(token);
  const issuer = String(decoded?.iss || '');
  return issuer.includes('login.microsoftonline.com') || issuer.includes('sts.windows.net');
};

// Verify JWT and attach user to request
exports.protect = async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return res.status(401).json({ success: false, message: 'Not authorized – no token' });
  }

  try {
    const blacklisted = await prisma.tokenBlacklist.findUnique({ where: { token } });
    if (blacklisted) {
      return res.status(401).json({ success: false, message: 'Token has been revoked' });
    }

    // Check if token is Entra ID or local JWT
    let decoded;
    let email;
    let mappedRole;

    if (isLikelyEntraToken(token)) {
      decoded = await verifyEntraToken(token);
      email = String(decoded.preferred_username || decoded.email || '').toLowerCase();
      const claimsRole = decoded.roles?.[0] || decoded.extension_role;
      mappedRole = mapEntraRole(claimsRole);
    } else {
      // Fallback to local JWT validation
      decoded = jwt.verify(token, process.env.JWT_SECRET);
      const localUser = await prisma.user.findUnique({ where: { id: decoded.id } });
      if (!localUser) {
        return res.status(401).json({ success: false, message: 'User not found' });
      }
      email = localUser.email;
      mappedRole = localUser.role;
    }

    const user = email ? await prisma.user.findUnique({ where: { email } }) : null;

    if (user && !user.isActive) {
      return res.status(403).json({ success: false, message: 'Account has been deactivated' });
    }

    if (user) {
      const { password, ...userWithoutPassword } = user;
      req.user = userWithoutPassword;
    } else if (isLikelyEntraToken(token)) {
      req.user = {
        id: decoded.oid || decoded.sub,
        email,
        name: decoded.name || email,
        role: mappedRole,
        isActive: true,
        authProvider: 'entra',
      };
    } else {
      return res.status(401).json({ success: false, message: 'Not authorized - invalid local token' });
    }

    next();
  } catch (err) {
    return res.status(401).json({ success: false, message: 'Not authorized – token invalid or expired' });
  }
};

// Restrict to specific roles
exports.authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Role '${req.user.role}' is not permitted to access this resource`,
      });
    }
    next();
  };
};
