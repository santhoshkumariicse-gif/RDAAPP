const { prisma } = require('../config/database');

/**
 * Handles common pagination logic for many collections.
 */
exports.sanitizePagination = (pageValue, limitValue, maxLimit = 100) => {
  const page = Math.max(1, parseInt(pageValue, 10) || 1);
  const limit = Math.max(1, Math.min(maxLimit, parseInt(limitValue, 10) || 10));
  return { page, limit, skip: (page - 1) * limit };
};

/**
 * Common profile fetching utility.
 */
exports.findProfile = async (userId, role) => {
  if (role === 'driver') return prisma.driver.findUnique({ where: { userId } });
  if (role === 'owner') return prisma.lorryOwner.findUnique({ where: { userId } });
  return null;
};

/**
 * Standard audit logging utility.
 */
exports.logAudit = async (req, action, resource, details = {}, severity = 'LOW') => {
  try {
    await prisma.auditLog.create({
      data: {
        userId: req.user?.id,
        action,
        resource,
        details,
        ipAddress: req.ip || req.connection.remoteAddress,
        userAgent: req.get('User-Agent'),
        severity,
      }
    });
  } catch (err) {
    console.warn('Audit log failed:', err.message);
  }
};
