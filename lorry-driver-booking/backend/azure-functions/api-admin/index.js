const { getHandler } = require('../shared/handler');

module.exports = async function adminApi(context, req) {
  return getHandler()(context, req);
};
