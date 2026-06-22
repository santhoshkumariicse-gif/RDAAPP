const { getHandler } = require('../shared/handler');

module.exports = async function healthApi(context, req) {
  return getHandler()(context, req);
};
