const { getHandler } = require('../shared/handler');

module.exports = async function driversApi(context, req) {
  return getHandler()(context, req);
};
