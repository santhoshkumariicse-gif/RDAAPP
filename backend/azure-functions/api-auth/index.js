const { getHandler } = require('../shared/handler');

module.exports = async function authApi(context, req) {
  return getHandler()(context, req);
};
