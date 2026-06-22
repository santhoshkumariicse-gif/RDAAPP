const { getHandler } = require('../shared/handler');

module.exports = async function bookingsApi(context, req) {
  return getHandler()(context, req);
};
