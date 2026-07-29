const express = require('express');
const { body, param } = require('express-validator');
const router = express.Router();
const authController = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const { validateRequest } = require('../middleware/validate');
const { upload, validateMagicBytes } = require('../middleware/upload');
const { authLimiter, uploadLimiter } = require('../middleware/rateLimit');
const { auditLogout, auditPasswordChange, auditAvatarUpload } = require('../middleware/audit');

const isAllowedAuthEmail = (value) => {
  const normalized = String(value || '').toLowerCase();
  const adminEmail = String(process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  return normalized.endsWith('@gmail.com') || (adminEmail && normalized === adminEmail);
};

// POST /api/auth/register
router.post(
  '/register',
  [
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('phone').trim().notEmpty().withMessage('Mobile number is required'),
    body('role').isIn(['driver', 'owner']).withMessage('Role must be driver or owner'),
    body('transportName').if(body('role').equals('owner')).trim().notEmpty().withMessage('Transport name is required for owners'),
    body('licenseNumber').if(body('role').equals('driver')).trim().notEmpty().withMessage('License number is required for drivers'),
    body('termsAccepted').custom((value) => value === true).withMessage('Terms and Conditions must be accepted'),
    body('termsVersion').trim().notEmpty().withMessage('Terms version is required'),
    body('privacyAccepted').custom((value) => value === true).withMessage('Privacy Policy must be accepted'),
    body('privacyVersion').trim().notEmpty().withMessage('Privacy version is required'),
  ],
  validateRequest,
  authController.register
);

// POST /api/auth/login
router.post(
  '/login',
  [
    body('email')
      .isEmail().withMessage('Valid email required')
      .normalizeEmail()
      .custom(isAllowedAuthEmail)
      .withMessage('Only Gmail addresses are allowed (except configured admin email)'),
    body('password').notEmpty().withMessage('Password is required'),
  ],
  validateRequest,
  authController.login
);

// POST /api/auth/forgot-password
router.post(
  '/forgot-password',
  [
    body('email')
      .isEmail().withMessage('Valid email required')
      .normalizeEmail()
      .custom(isAllowedAuthEmail)
      .withMessage('Only Gmail addresses are allowed (except configured admin email)'),
  ],
  validateRequest,
  authController.forgotPassword
);

// GET /api/auth/verify-email/:token
router.get(
  '/verify-email/:token',
  [
    param('token').isLength({ min: 10 }).withMessage('Valid verify token required'),
  ],
  validateRequest,
  authController.verifyEmail
);

// POST /api/auth/verify-email-manual (development only)
router.post(
  '/verify-email-manual',
  [
    body('email').isEmail().withMessage('Valid email required').normalizeEmail(),
  ],
  validateRequest,
  authController.verifyEmailManual
);

// PUT /api/auth/reset-password/:token
router.put(
  '/reset-password/:token',
  [
    param('token').isLength({ min: 10 }).withMessage('Valid reset token required'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  ],
  validateRequest,
  authController.resetPassword
);

// POST /api/auth/logout
router.post('/logout', protect, auditLogout, authController.logout);

// GET /api/auth/me
router.get('/me', protect, authController.getMe);

// PUT /api/auth/change-password
router.put('/change-password', protect, auditPasswordChange, authController.changePassword);

// POST /api/auth/avatar
router.post('/avatar', protect, uploadLimiter, upload.single('avatar'), validateMagicBytes, auditAvatarUpload, authController.uploadAvatar);

// POST /api/auth/register-mobile - Send signup OTP
router.post(
  '/register-mobile',
  [
    body('phone').trim().notEmpty().withMessage('Mobile number is required')
  ],
  validateRequest,
  authController.registerMobile
);

// POST /api/auth/verify-otp - Verify signup OTP & register user
router.post(
  '/verify-otp',
  [
    body('phone').trim().notEmpty().withMessage('Mobile number is required'),
    body('otp').trim().notEmpty().withMessage('OTP is required'),
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('role').isIn(['driver', 'owner']).withMessage('Role must be driver or owner')
  ],
  validateRequest,
  authController.verifyOtp
);

// POST /api/auth/login-mobile - Send login OTP
router.post(
  '/login-mobile',
  [
    body('phone').trim().notEmpty().withMessage('Mobile number is required')
  ],
  validateRequest,
  authController.loginMobile
);

// POST /api/auth/verify-login-otp - Verify login OTP & log user in
router.post(
  '/verify-login-otp',
  [
    body('phone').trim().notEmpty().withMessage('Mobile number is required'),
    body('otp').trim().notEmpty().withMessage('OTP is required')
  ],
  validateRequest,
  authController.verifyLoginOtp
);

// POST /api/auth/refresh - Issue new access token from refresh token
router.post(
  '/refresh',
  [
    body('refreshToken').notEmpty().withMessage('Refresh token is required'),
  ],
  validateRequest,
  authController.refreshToken
);

// POST /api/auth/revoke - Revoke all sessions for a user (forced logout)
router.post('/revoke', protect, authController.revokeSessions);

module.exports = router;
