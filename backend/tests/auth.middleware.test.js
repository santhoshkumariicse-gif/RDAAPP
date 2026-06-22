const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

const { authorize } = require('../src/middleware/auth');

describe('authorize middleware', () => {
  const runAuthorize = (roles, userRole) => {
    let statusCode;
    let body;
    const req = { user: { role: userRole } };
    const res = {
      status(code) {
        statusCode = code;
        return this;
      },
      json(payload) {
        body = payload;
        return this;
      },
    };
    let nextCalled = false;
    authorize(...roles)(req, res, () => {
      nextCalled = true;
    });
    return { statusCode, body, nextCalled };
  };

  it('allows matching role', () => {
    const result = runAuthorize(['owner', 'admin'], 'owner');
    assert.equal(result.nextCalled, true);
    assert.equal(result.statusCode, undefined);
  });

  it('blocks disallowed role with 403', () => {
    const result = runAuthorize(['admin'], 'driver');
    assert.equal(result.nextCalled, false);
    assert.equal(result.statusCode, 403);
    assert.match(result.body.message, /not permitted/i);
  });
});
