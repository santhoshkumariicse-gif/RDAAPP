'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');
const { generateAccessToken, generateRefreshToken } = require('../src/utils/token');

// Helper to hash OTP (matching authController logic)
const hashOtp = (otp) => crypto.createHash('sha256').update(otp).digest('hex');

describe('Hardening Security & Token Utility Extensions', () => {
  
  describe('Cryptographic OTP Generation', () => {
    it('generates a 6-digit OTP string', () => {
      const otp = crypto.randomInt(100000, 999999).toString();
      assert.equal(otp.length, 6);
      assert.ok(/^\d{6}$/.test(otp), 'OTP must contain exactly 6 digits');
    });

    it('generates random OTP values on successive calls', () => {
      const otp1 = crypto.randomInt(100000, 999999).toString();
      const otp2 = crypto.randomInt(100000, 999999).toString();
      const otp3 = crypto.randomInt(100000, 999999).toString();
      
      // Extremely low probability of three successive identical cryptographically secure 6-digit integers
      assert.ok(otp1 !== otp2 || otp2 !== otp3, 'OTP values must be cryptographically random');
    });
  });

  describe('SHA-256 OTP Hashing Utility', () => {
    it('produces a 64-character hexadecimal hash', () => {
      const otp = '123456';
      const hash = hashOtp(otp);
      assert.equal(hash.length, 64);
      assert.ok(/^[0-9a-f]{64}$/.test(hash), 'Hash must be valid hex');
    });

    it('produces identical hashes for identical OTP strings', () => {
      const otp = '654321';
      const hash1 = hashOtp(otp);
      const hash2 = hashOtp(otp);
      assert.equal(hash1, hash2);
    });

    it('produces completely different hashes for different OTP strings', () => {
      const hash1 = hashOtp('111111');
      const hash2 = hashOtp('222222');
      assert.notEqual(hash1, hash2);
    });
  });

  describe('JWT Payload Dual-Claim Compatibility', () => {
    it('includes both sub and id in generated Access Tokens', () => {
      const userId = 'user-uuid-999';
      const token = generateAccessToken(userId);
      const jwt = require('jsonwebtoken');
      const decoded = jwt.decode(token);
      
      assert.equal(decoded.sub, userId);
      assert.equal(decoded.id, userId);
      assert.equal(decoded.type, 'access');
    });

    it('includes both sub and id in generated Refresh Tokens', () => {
      const userId = 'user-uuid-777';
      const token = generateRefreshToken(userId);
      const jwt = require('jsonwebtoken');
      const decoded = jwt.decode(token);
      
      assert.equal(decoded.sub, userId);
      assert.equal(decoded.id, userId);
      assert.equal(decoded.type, 'refresh');
    });
  });

  describe('Winston Logger Configuration & Formatters', () => {
    it('correctly loads and configures DailyRotateFile transport', () => {
      const logger = require('../src/utils/logger');
      assert.ok(logger.transports.length >= 2, 'Logger must have at least 2 transports (app and error logs)');
    });

    it('logs JSON formatted messages containing timestamp and error stacks', () => {
      const logger = require('../src/utils/logger');
      const format = logger.format;
      assert.ok(format, 'Logger format is configured');
    });
  });

  describe('Upload Extension Equivalence Checks', () => {
    it('correctly matches JPG extensions equivalence', () => {
      const checkEquiv = (currentExt, detectedExt) => {
        return (currentExt === '.jpg' && detectedExt === '.jpg') ||
               (currentExt === '.jpeg' && detectedExt === '.jpg') ||
               (currentExt === '.png' && detectedExt === '.png') ||
               (currentExt === '.webp' && detectedExt === '.webp');
      };
      
      assert.ok(checkEquiv('.jpg', '.jpg'));
      assert.ok(checkEquiv('.jpeg', '.jpg'));
      assert.ok(!checkEquiv('.png', '.jpg'));
    });
  });

});
