const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

const {
  calculateBookingTotalAmount,
  calculatePlatformFee,
  sanitizePagination,
  serializeBooking,
  toApiBookingStatus,
  toDbBookingStatus,
} = require('../src/utils/booking');

describe('booking utils', () => {
  it('sanitizePagination clamps page and limit', () => {
    assert.deepEqual(sanitizePagination('0', '999'), { page: 1, limit: 50 });
    assert.deepEqual(sanitizePagination('3', '20'), { page: 3, limit: 20 });
  });

  it('maps booking status between API and DB formats', () => {
    assert.equal(toDbBookingStatus('in-progress'), 'in_progress');
    assert.equal(toApiBookingStatus('in_progress'), 'in-progress');
  });

  it('serializeBooking exposes API status', () => {
    const serialized = serializeBooking({ id: '1', status: 'in_progress' });
    assert.equal(serialized.status, 'in-progress');
  });

  it('calculateBookingTotalAmount returns inclusive day rate', () => {
    const total = calculateBookingTotalAmount('2026-05-01', '2026-05-03', 1000);
    assert.equal(total, 3000);
  });

  it('calculateBookingTotalAmount rejects invalid range', () => {
    assert.equal(calculateBookingTotalAmount('2026-05-10', '2026-05-01', 1000), null);
  });

  it('calculatePlatformFee rounds to 2 decimals', () => {
    assert.equal(calculatePlatformFee(1000, 0.1), 100);
    assert.equal(calculatePlatformFee('bad'), 0);
  });
});
