/**
 * Core utility functions for standardizing common backend operations.
 * Focused on robustness, readability, and reusability.
 */

/**
 * Standardizes pagination logic across all list endpoints.
 * @param {Object} query - Express request query object
 * @returns {Object} { skip, take, page, limit }
 */
exports.getPagination = (query) => {
  const page = Math.max(1, parseInt(query.page) || 1);
  const limit = Math.max(1, Math.min(100, parseInt(query.limit) || 10));
  return {
    skip: (page - 1) * limit,
    take: limit,
    page,
    limit
  };
};

/**
 * Safely fetches a user's role-specific profile (Driver or Owner).
 * @param {Object} prisma - Prisma client instance
 * @param {string} userId - The unique ID of the user
 * @param {string} role - User role ('driver' or 'owner')
 * @returns {Promise<Object|null>}
 */
exports.getUserProfile = async (prisma, userId, role) => {
  if (!userId || !role) return null;
  
  const model = role === 'driver' ? prisma.driver : role === 'owner' ? prisma.lorryOwner : null;
  if (!model) return null;

  try {
    return await model.findUnique({ where: { userId } });
  } catch (error) {
    console.error(`Error fetching ${role} profile for user ${userId}:`, error.message);
    return null;
  }
};

/**
 * Formats a standardized API response.
 * @param {boolean} success - Operation status
 * @param {string} message - Descriptive message
 * @param {Object} data - Payload (optional)
 * @returns {Object} Standardized response object
 */
exports.formatResponse = (success, message, data = null) => {
  const response = { success, message };
  if (data) response.data = data;
  return response;
};

/**
 * Calculates a date range in a robust, timezone-neutral way.
 * @param {Date|string} date - Starting date
 * @param {number} days - Number of days to add
 * @returns {Date}
 */
exports.addDays = (date, days) => {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
};
