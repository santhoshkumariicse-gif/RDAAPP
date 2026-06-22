const { getHandler } = require('../shared/handler');

module.exports = async function ownersApi(context, req) {
  return getHandler()(context, req);
};
