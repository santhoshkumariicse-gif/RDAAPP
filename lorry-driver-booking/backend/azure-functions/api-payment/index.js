const { getHandler } = require('../shared/handler');

module.exports = async function paymentApi(context, req) {
  return getHandler()(context, req);
};
