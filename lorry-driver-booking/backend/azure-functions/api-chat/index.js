const { getHandler } = require('../shared/handler');

module.exports = async function chatApi(context, req) {
  return getHandler()(context, req);
};
