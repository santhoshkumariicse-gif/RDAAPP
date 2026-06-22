const { getHandler } = require('../shared/handler');

module.exports = async function walletApi(context, req) {
  return getHandler()(context, req);
};
