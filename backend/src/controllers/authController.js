const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { validationResult } = require('express-validator');
const { OAuth2Client } = require('google-auth-library');
const { prisma } = require('../config/database');
const notificationService = require('../services/notificationService');
const { logAudit } = require('../utils/common');
const logger = require('../utils/logger');
const {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
} = require('../utils/token');

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const isAllowedGmail = (email) => typeof email === 'string' && email.toLowerCase().endsWith('@gmail.com');
const isAllowedAuthEmail = (email) => {
  const normalized = String(email || '').toLowerCase().trim();
  const adminEmail = String(process.env.ADMIN_EMAIL || '').toLowerCase().trim();
  return isAllowedGmail(normalized) || (adminEmail && normalized === adminEmail);
};

// Legacy signToken – kept for backward compatibility within this file
const signToken = (userId) => generateAccessToken(userId);

const hashOtp = (otp) => crypto.createHash('sha256').update(otp).digest('hex');

/** Persist a refresh token in the DB (30-day expiry). */
async function saveRefreshToken(userId, token) {
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  await prisma.refreshToken.create({ data: { token, userId, expiresAt } });
}

const hashPassword = async (password) => {
  return await bcrypt.hash(password, 12);
};
const comparePassword = async (candidatePassword, hash) => {
  if (!hash) return false;
  return await bcrypt.compare(candidatePassword, hash);
};

// @desc    Register a new user (driver or owner)
// @route   POST /api/auth/register
// @access  Public
exports.register = async (req, res) => {
  const { name, email, password, phone, role, profileData, termsVersion, privacyVersion } = req.body;

  try {
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return res.status(409).json({ success: false, message: 'Email already registered' });
    }

    const verificationToken = crypto.randomBytes(32).toString('hex');
    const hashedVerificationToken = crypto.createHash('sha256').update(verificationToken).digest('hex');

    let hashedPassword = null;
    if (password) {
      hashedPassword = await hashPassword(password);
    }

    // Use Prisma transaction to create user and profile
    const user = await prisma.$transaction(async (tx) => {
      const newUser = await tx.user.create({
        data: {
          name,
          email,
          password: hashedPassword,
          phone,
          role,
          isVerified: false,
          verificationToken: hashedVerificationToken,
          termsAccepted: true,
          termsAcceptedAt: new Date(),
          termsVersion,
          privacyAccepted: true,
          privacyAcceptedAt: new Date(),
          privacyVersion,
        }
      });

      if (role === 'driver') {
        const {
          licenseNumber, licenseType, licenseExpiry,
          yearsExperience, baseLocation, bio,
        } = profileData || {};

        // Validate required driver fields
        if (!licenseNumber) {
          throw new Error('License number is required for driver registration');
        }
        if (!licenseType) {
          throw new Error('License type is required for driver registration');
        }
        if (!licenseExpiry) {
          throw new Error('License expiry date is required for driver registration');
        }

        const newDriver = await tx.driver.create({
          data: {
            userId: newUser.id,
            licenseNumber,
            licenseType,
            licenseExpiry: new Date(licenseExpiry).toISOString(),
            yearsExperience: yearsExperience || 0,
            baseLocation: baseLocation || {},
            bio,
          }
        });

        await tx.availability.create({
          data: {
            driverId: newDriver.id,
            weeklySchedule: []
          }
        });
      }

      if (role === 'owner') {
        const {
          companyName, companyRegistrationNo, vatNumber,
          address, contactPerson,
        } = profileData || {};

        // Validate required owner fields
        if (!companyName) {
          throw new Error('Company name is required for owner registration');
        }

        await tx.lorryOwner.create({
          data: {
            userId: newUser.id,
            companyName,
            companyRegistrationNo,
            vatNumber,
            address: address ? address : undefined,
            contactPerson: contactPerson ? contactPerson : undefined,
          }
        });
      }
      return newUser;
    });

    // In development mode (no SMTP configured), auto-verify the user account for easier testing
    if (!process.env.SMTP_USER && process.env.NODE_ENV === 'development') {
      await prisma.user.update({
        where: { id: user.id },
        data: { isVerified: true, verificationToken: null }
      });
      console.log(`[Development] Auto-verified user: ${user.email}`);
      return res.status(201).json({ 
        success: true, 
        message: 'Registration successful! You can now log in immediately (auto-verified in development mode).' 
      });
    }

    // Production mode: Send verification email
    const baseClientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
    const verifyUrl = `${baseClientUrl}/verify-email/${verificationToken}`;

    try {
      await notificationService.sendVerificationEmail(user.email, user.name, verifyUrl);
    } catch (mailErr) {
      console.error('Failed to send verification email:', mailErr);
    }

    return res.status(201).json({ success: true, message: 'Registration successful. Please check your email to verify your account.' });
  } catch (err) {
    console.error('register error:', err);
    // Check if it's a custom validation error we threw
    if (err.message && err.message.includes('required')) {
      return res.status(400).json({ success: false, message: err.message });
    }
    // Check for unique constraint violations
    if (err.code === 'P2002') {
      const field = err.meta?.target?.[0] || 'field';
      return res.status(409).json({ success: false, message: `This ${field} is already in use` });
    }
    // Check for invalid data errors
    if (err.message && err.message.includes('Invalid')) {
      return res.status(400).json({ success: false, message: err.message });
    }
    return res.status(500).json({ success: false, message: 'Server error during registration. Please try again.' });
  }
};

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
exports.login = async (req, res) => {
  const email = String(req.body.email || '').toLowerCase().trim();
  const { password } = req.body;

  try {
    let user = await prisma.user.findUnique({ where: { email } });
    const isMatch = user && await comparePassword(password, user.password);

    if (!user || !isMatch) {
      if (user) {
        req.user = { id: user.id };
        logAudit(req, 'FAILED_LOGIN', 'USER', {
          email,
          reason: 'Invalid credentials',
        }, 'HIGH');
      }
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    if (!user.isVerified) {
      const isDevAutoVerify = process.env.NODE_ENV === 'development' && !process.env.SMTP_USER;
      if (isDevAutoVerify) {
        user = await prisma.user.update({
          where: { id: user.id },
          data: { isVerified: true, verificationToken: null }
        });
        console.log(`[Development] Auto-verified on login: ${user.email}`);
      } else {
        return res.status(403).json({ success: false, message: 'Please verify your email address before logging in' });
      }
    }

    if (!user.isActive) {
      return res.status(403).json({ success: false, message: 'Account has been deactivated' });
    }

    const accessToken  = generateAccessToken(user.id);
    const refreshTok   = generateRefreshToken(user.id);
    await saveRefreshToken(user.id, refreshTok);

    const userOut = { _id: user.id, id: user.id, name: user.name, email: user.email, role: user.role };

    req.user = { id: user.id };
    logAudit(req, 'LOGIN', 'USER', {
      email: user.email,
      role: user.role,
    }, 'MEDIUM');

    return res.status(200).json({ success: true, token: accessToken, refreshToken: refreshTok, user: userOut });
  } catch (err) {
    logger.error('login error', { error: err.message });
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

// @desc    Get current authenticated user
// @route   GET /api/auth/me
// @access  Private
exports.getMe = async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: { id: true, name: true, email: true, role: true, phone: true, avatar: true, isVerified: true, isActive: true }
    });

    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    let profile = null;
    if (user.role === 'driver') {
      profile = await prisma.driver.findUnique({ where: { userId: user.id } });
    } else if (user.role === 'owner') {
      profile = await prisma.lorryOwner.findUnique({ where: { userId: user.id } });
    }

    return res.status(200).json({ success: true, user: { ...user, _id: user.id }, profile });
  } catch (err) {
    console.error("getMe error:", err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

// @desc    Change password
// @route   PUT /api/auth/change-password
// @access  Private
exports.changePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  try {
    const user = await prisma.user.findUnique({ where: { id: req.user.id } });
    const isMatch = await comparePassword(currentPassword, user.password);

    if (!isMatch) {
      await prisma.auditLog.create({
        data: {
          userId: req.user.id,
          action: 'FAILED_PASSWORD_CHANGE',
          resource: 'USER',
          details: {
            reason: 'Current password incorrect',
            ipAddress: req.ip || req.connection.remoteAddress,
            userAgent: req.get('User-Agent'),
          },
          ipAddress: req.ip || req.connection.remoteAddress,
          userAgent: req.get('User-Agent'),
          severity: 'HIGH',
        }
      });
      return res.status(401).json({ success: false, message: 'Current password is incorrect' });
    }

    const hashedPassword = await hashPassword(newPassword);
    await prisma.user.update({
      where: { id: req.user.id },
      data: { password: hashedPassword }
    });

    await prisma.refreshToken.updateMany({
      where: { userId: req.user.id, revoked: false },
      data: { revoked: true }
    }).catch(() => {});

    await prisma.auditLog.create({
      data: {
        userId: req.user.id,
        action: 'PASSWORD_CHANGE',
        resource: 'USER',
        details: {
          email: req.user.email,
          role: req.user.role,
          ipAddress: req.ip || req.connection.remoteAddress,
          userAgent: req.get('User-Agent'),
        },
        ipAddress: req.ip || req.connection.remoteAddress,
        userAgent: req.get('User-Agent'),
        severity: 'HIGH',
      }
    });

    return res.status(200).json({ success: true, message: 'Password updated successfully' });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

// @desc    Request password reset link
// @route   POST /api/auth/forgot-password
// @access  Public
exports.forgotPassword = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  try {
    const email = String(req.body.email || '').toLowerCase().trim();
    if (!isAllowedAuthEmail(email)) {
      return res.status(400).json({ success: false, message: 'Only Gmail addresses are allowed (except configured admin email)' });
    }

    const user = await prisma.user.findUnique({ where: { email } });

    if (!user) {
      return res.status(200).json({
        success: true,
        message: 'If an account exists, a reset link has been sent to the email.',
      });
    }

    const resetToken = crypto.randomBytes(32).toString('hex');
    const hashedToken = crypto.createHash('sha256').update(resetToken).digest('hex');

    await prisma.user.update({
      where: { id: user.id },
      data: {
        resetPasswordToken: hashedToken,
        resetPasswordExpire: new Date(Date.now() + 15 * 60 * 1000)
      }
    });

    const baseClientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
    const resetUrl = `${baseClientUrl}/reset-password/${resetToken}`;

    try {
      await notificationService.sendPasswordResetEmail(user.email, user.name, resetUrl);
    } catch (mailErr) {
      await prisma.user.update({
        where: { id: user.id },
        data: {
          resetPasswordToken: null,
          resetPasswordExpire: null
        }
      });
      throw mailErr;
    }

    return res.status(200).json({
      success: true,
      message: 'If an account exists, a reset link has been sent to the email.',
    });
  } catch (err) {
    console.error('forgotPassword error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

// @desc    Reset password with token
// @route   PUT /api/auth/reset-password/:token
// @access  Public
exports.resetPassword = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  try {
    const hashedToken = crypto.createHash('sha256').update(req.params.token).digest('hex');
    const user = await prisma.user.findFirst({
      where: {
        resetPasswordToken: hashedToken,
        resetPasswordExpire: { gt: new Date() }
      }
    });

    if (!user) {
      return res.status(400).json({ success: false, message: 'Reset token is invalid or expired' });
    }

    const hashedPassword = await hashPassword(req.body.password);

    await prisma.user.update({
      where: { id: user.id },
      data: {
        password: hashedPassword,
        resetPasswordToken: null,
        resetPasswordExpire: null
      }
    });

    await prisma.refreshToken.updateMany({
      where: { userId: user.id, revoked: false },
      data: { revoked: true }
    }).catch(() => {});

    return res.status(200).json({ success: true, message: 'Password reset successful. You can now sign in.' });
  } catch (err) {
    console.error('resetPassword error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

// @desc    Sign in / sign up with Google
// @route   POST /api/auth/google
// @access  Public
exports.googleLogin = async (req, res) => {
  const { credential, role, termsAccepted, termsVersion, privacyAccepted, privacyVersion } = req.body;
  if (!credential) {
    return res.status(400).json({ success: false, message: 'Google credential is required' });
  }

  try {
    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    const payload = ticket.getPayload();
    const { sub: googleId, email, name, picture, email_verified: emailVerified } = payload;

    if (!emailVerified || !isAllowedGmail(email)) {
      return res.status(403).json({ success: false, message: 'Only verified Gmail accounts are allowed' });
    }

    let user = await prisma.user.findFirst({
      where: { OR: [{ googleId }, { email }] }
    });

    if (!user) {
      if (!role || !['driver', 'owner'].includes(role)) {
        return res.status(400).json({ success: false, needsRole: true, message: 'Please select a role to continue' });
      }
      if (termsAccepted !== true || !termsVersion) {
        return res.status(400).json({ success: false, message: 'Terms and Conditions must be accepted' });
      }
      if (privacyAccepted !== true || !privacyVersion) {
        return res.status(400).json({ success: false, message: 'Privacy Policy must be accepted' });
      }

      user = await prisma.$transaction(async (tx) => {
        const newUser = await tx.user.create({
          data: {
            name, email, googleId, role, avatar: picture || null,
            isVerified: true, isActive: true,
            termsAccepted: true, termsAcceptedAt: new Date(), termsVersion,
            privacyAccepted: true, privacyAcceptedAt: new Date(), privacyVersion,
          }
        });
        if (role === 'driver') {
          const newDriver = await tx.driver.create({ data: { userId: newUser.id, licenseNumber: googleId, licenseType: 'MGV', licenseExpiry: new Date(), baseLocation: {} } });
          await tx.availability.create({ data: { driverId: newDriver.id } });
        } else if (role === 'owner') {
          await tx.lorryOwner.create({ data: { userId: newUser.id, companyName: name } });
        }
        return newUser;
      });
    } else {
      if (!user.googleId) {
        user = await prisma.user.update({
          where: { id: user.id },
          data: { googleId, avatar: user.avatar || picture || null }
        });
      }
    }

    if (!user.isActive) {
      return res.status(403).json({ success: false, message: 'Account has been deactivated' });
    }

    const token = signToken(user.id);
    const userOut = { _id: user.id, id: user.id, name: user.name, email: user.email, role: user.role };
    return res.status(200).json({ success: true, token, user: userOut });
  } catch (err) {
    console.error('Google login error:', err);
    return res.status(401).json({ success: false, message: 'Google authentication failed' });
  }
};

// @desc    Upload user avatar
// @route   POST /api/auth/avatar
// @access  Private
exports.uploadAvatar = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please upload an image file' });
    }

    const { uploadFile } = require('../utils/uploadService');
    const avatarUrl = await uploadFile(
      req.file.buffer, 
      req.file.originalname, 
      req.user.id, 
      req.file.mimetype
    );

    const user = await prisma.user.update({
      where: { id: req.user.id },
      data: { avatar: avatarUrl }
    });

    return res.status(200).json({ success: true, avatarUrl, message: 'Avatar updated successfully' });
  } catch (err) {
    console.error('Upload avatar error:', err);
    return res.status(500).json({ success: false, message: 'Server error during avatar upload' });
  }
};

// @desc    Logout user and blacklist token
// @route   POST /api/auth/logout
// @access  Private
exports.logout = async (req, res) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (token) {
      const decoded = jwt.decode(token);
      const expiresAt = decoded ? new Date(decoded.exp * 1000) : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

      await prisma.tokenBlacklist.create({ data: { token, expiresAt } })
        .catch(e => logger.error("Blacklist error", { error: e.message }));
    }

    const { refreshToken } = req.body;
    if (refreshToken) {
      await prisma.refreshToken.update({
        where: { token: refreshToken },
        data: { revoked: true }
      }).catch(() => {});
    }

    if (req.user?.id) {
      await prisma.refreshToken.updateMany({
        where: { userId: req.user.id, revoked: false },
        data: { revoked: true }
      }).catch(() => {});
    }

    await prisma.auditLog.create({
      data: {
        userId: req.user.id,
        action: 'LOGOUT',
        resource: 'USER',
        details: {
          email: req.user.email,
          role: req.user.role,
          ipAddress: req.ip || req.connection.remoteAddress,
          userAgent: req.get('User-Agent'),
        },
        ipAddress: req.ip || req.connection.remoteAddress,
        userAgent: req.get('User-Agent'),
        severity: 'MEDIUM',
      }
    });

    return res.status(200).json({ success: true, message: 'Logged out successfully' });
  } catch (err) {
    console.error('Logout error:', err);
    return res.status(500).json({ success: false, message: 'Server error during logout' });
  }
};

// @desc    Verify email with token
// @route   GET /api/auth/verify-email/:token
// @access  Public
exports.verifyEmail = async (req, res) => {
  try {
    const hashedToken = crypto.createHash('sha256').update(req.params.token).digest('hex');
    const user = await prisma.user.findFirst({ where: { verificationToken: hashedToken } });

    if (!user) {
      return res.status(400).json({ success: false, message: 'Invalid or expired verification token' });
    }

    await prisma.user.update({
      where: { id: user.id },
      data: {
        isVerified: true,
        verificationToken: null
      }
    });

    return res.status(200).json({ success: true, message: 'Email verified successfully. You can now log in.' });
  } catch (err) {
    console.error('verifyEmail error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

// @desc    Manually verify email (development-only)
// @route   POST /api/auth/verify-email-manual
// @access  Public (development only)
exports.verifyEmailManual = async (req, res) => {
  // Only allow in development mode
  if (process.env.NODE_ENV !== 'development') {
    return res.status(403).json({ success: false, message: 'This endpoint is only available in development mode' });
  }

  const { email } = req.body;

  if (!email) {
    return res.status(400).json({ success: false, message: 'Email is required' });
  }

  try {
    const user = await prisma.user.findUnique({ where: { email: String(email).toLowerCase().trim() } });

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    await prisma.user.update({
      where: { id: user.id },
      data: {
        isVerified: true,
        verificationToken: null
      }
    });

    console.log(`[Development] Manually verified email: ${email}`);
    return res.status(200).json({ success: true, message: `Email ${email} verified successfully. You can now log in.` });
  } catch (err) {
    console.error('verifyEmailManual error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

// @desc    Register mobile (send OTP)
// @route   POST /api/auth/register-mobile
// @access  Public
exports.registerMobile = async (req, res) => {
  const { phone } = req.body;
  if (!phone) {
    return res.status(400).json({ success: false, message: 'Mobile number is required' });
  }

  try {
    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { phone }
    });
    if (existingUser) {
      return res.status(409).json({ success: false, message: 'Mobile number is already registered' });
    }

    // Lockout & cool-down checks
    const existingOtp = await prisma.otp.findUnique({ where: { phone } });
    if (existingOtp) {
      if (existingOtp.lockedUntil && existingOtp.lockedUntil > new Date()) {
        const remainingTime = Math.ceil((existingOtp.lockedUntil.getTime() - Date.now()) / (60 * 1000));
        return res.status(429).json({ success: false, message: `Too many failed attempts. Try again in ${remainingTime} minutes.` });
      }
      const timeSinceLastOtp = Date.now() - new Date(existingOtp.updatedAt).getTime();
      if (timeSinceLastOtp < 60 * 1000) {
        const waitSeconds = Math.ceil((60 * 1000 - timeSinceLastOtp) / 1000);
        return res.status(429).json({ success: false, message: `Please wait ${waitSeconds} seconds before requesting a new OTP.` });
      }
    }

    // Generate cryptographically secure 6-digit OTP
    const otp = crypto.randomInt(100000, 999999).toString();
    const hashedOtp = hashOtp(otp);
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes expiry

    // Store OTP in DB
    await prisma.otp.upsert({
      where: { phone },
      update: { hashedOtp, verified: false, attempts: 0, expiresAt, lockedUntil: null, updatedAt: new Date() },
      create: { phone, hashedOtp, verified: false, expiresAt }
    });

    console.log(`[OTP] Generated OTP for ${phone}: ${otp}`);

    const isDev = process.env.NODE_ENV === 'development' || !process.env.SMTP_USER;
    return res.status(200).json({
      success: true,
      message: 'OTP sent successfully',
      otp: isDev ? otp : undefined
    });
  } catch (err) {
    console.error('registerMobile error:', err);
    return res.status(500).json({ success: false, message: 'Server error during OTP generation' });
  }
};

// @desc    Verify registration OTP and complete signup
// @route   POST /api/auth/verify-otp
// @access  Public
exports.verifyOtp = async (req, res) => {
  const { phone, otp, name, role, transportName, licenseNumber, termsVersion, privacyVersion } = req.body;

  if (!phone || !otp || !name || !role) {
    return res.status(400).json({ success: false, message: 'Missing required fields' });
  }

  try {
    // Validate OTP
    const otpRecord = await prisma.otp.findUnique({
      where: { phone }
    });

    if (!otpRecord) {
      return res.status(400).json({ success: false, message: 'Invalid or expired OTP' });
    }

    // Check if locked out
    if (otpRecord.lockedUntil && otpRecord.lockedUntil > new Date()) {
      const remainingTime = Math.ceil((otpRecord.lockedUntil.getTime() - Date.now()) / (60 * 1000));
      return res.status(429).json({ success: false, message: `Too many failed attempts. Try again in ${remainingTime} minutes.` });
    }

    // Check if expired
    if (otpRecord.expiresAt < new Date()) {
      return res.status(400).json({ success: false, message: 'OTP has expired' });
    }

    // Check if attempts exceeded
    if (otpRecord.attempts >= 5) {
      const lockedUntil = new Date(Date.now() + 15 * 60 * 1000);
      await prisma.otp.update({
        where: { phone },
        data: { lockedUntil }
      });
      return res.status(429).json({ success: false, message: 'Too many verification attempts. Lockout for 15 minutes.' });
    }

    // Verify OTP value hash
    const hashedCandidate = hashOtp(otp);
    if (otpRecord.hashedOtp !== hashedCandidate) {
      const newAttempts = otpRecord.attempts + 1;
      const remaining = 5 - newAttempts;
      
      if (remaining <= 0) {
        const lockedUntil = new Date(Date.now() + 15 * 60 * 1000);
        await prisma.otp.update({
          where: { phone },
          data: { attempts: newAttempts, lockedUntil }
        });
        return res.status(429).json({ success: false, message: 'Too many attempts. Lockout for 15 minutes.' });
      }

      await prisma.otp.update({
        where: { phone },
        data: { attempts: newAttempts }
      });
      return res.status(400).json({ success: false, message: `Invalid OTP. ${remaining} attempts remaining.` });
    }

    // Delete OTP record
    await prisma.otp.delete({ where: { phone } }).catch(() => {});

    // Create user and profile in a transaction
    const user = await prisma.$transaction(async (tx) => {
      const newUser = await tx.user.create({
        data: {
          name,
          phone,
          role,
          isVerified: true,
          termsAccepted: true,
          termsAcceptedAt: new Date(),
          termsVersion: termsVersion || 'v1.0',
          privacyAccepted: true,
          privacyAcceptedAt: new Date(),
          privacyVersion: privacyVersion || 'v1.0'
        }
      });

      if (role === 'driver') {
        const newDriver = await tx.driver.create({
          data: {
            userId: newUser.id,
            licenseNumber: licenseNumber || `LIC-${newUser.id.substring(0, 8).toUpperCase()}`,
            licenseType: 'MGV',
            licenseExpiry: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000), // 1 year from now
            yearsExperience: 0,
            baseLocation: {}
          }
        });

        await tx.availability.create({
          data: {
            driverId: newDriver.id,
            weeklySchedule: []
          }
        });
      } else if (role === 'owner') {
        await tx.lorryOwner.create({
          data: {
            userId: newUser.id,
            companyName: transportName || 'Independent Owner'
          }
        });
      }

      return newUser;
    });

    const token = generateAccessToken(user.id);
    const refreshToken = generateRefreshToken(user.id);
    await saveRefreshToken(user.id, refreshToken);

    const userOut = { _id: user.id, id: user.id, name: user.name, phone: user.phone, role: user.role };

    return res.status(201).json({
      success: true,
      message: 'Registration successful!',
      token,
      refreshToken,
      user: userOut
    });
  } catch (err) {
    console.error('verifyOtp error:', err);
    if (err.code === 'P2002') {
      const field = err.meta?.target?.[0] || 'field';
      return res.status(409).json({ success: false, message: `This ${field} is already in use` });
    }
    return res.status(500).json({ success: false, message: 'Server error during registration verification' });
  }
};

// @desc    Login mobile (send OTP)
// @route   POST /api/auth/login-mobile
// @access  Public
exports.loginMobile = async (req, res) => {
  const { phone } = req.body;
  if (!phone) {
    return res.status(400).json({ success: false, message: 'Mobile number is required' });
  }

  try {
    // Check if user exists
    const user = await prisma.user.findUnique({
      where: { phone }
    });
    if (!user) {
      return res.status(404).json({ success: false, message: 'Mobile number is not registered' });
    }

    if (!user.isActive) {
      return res.status(403).json({ success: false, message: 'Account has been deactivated' });
    }

    // Lockout & cool-down checks
    const existingOtp = await prisma.otp.findUnique({ where: { phone } });
    if (existingOtp) {
      if (existingOtp.lockedUntil && existingOtp.lockedUntil > new Date()) {
        const remainingTime = Math.ceil((existingOtp.lockedUntil.getTime() - Date.now()) / (60 * 1000));
        return res.status(429).json({ success: false, message: `Too many failed attempts. Try again in ${remainingTime} minutes.` });
      }
      const timeSinceLastOtp = Date.now() - new Date(existingOtp.updatedAt).getTime();
      if (timeSinceLastOtp < 60 * 1000) {
        const waitSeconds = Math.ceil((60 * 1000 - timeSinceLastOtp) / 1000);
        return res.status(429).json({ success: false, message: `Please wait ${waitSeconds} seconds before requesting a new OTP.` });
      }
    }

    // Generate OTP
    const otp = crypto.randomInt(100000, 999999).toString();
    const hashedOtp = hashOtp(otp);
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes expiry

    // Store OTP in DB
    await prisma.otp.upsert({
      where: { phone },
      update: { hashedOtp, verified: false, attempts: 0, expiresAt, lockedUntil: null, updatedAt: new Date() },
      create: { phone, hashedOtp, verified: false, expiresAt }
    });

    console.log(`[OTP] Generated Login OTP for ${phone}: ${otp}`);

    const isDev = process.env.NODE_ENV === 'development' || !process.env.SMTP_USER;
    return res.status(200).json({
      success: true,
      message: 'OTP sent successfully',
      otp: isDev ? otp : undefined
    });
  } catch (err) {
    console.error('loginMobile error:', err);
    return res.status(500).json({ success: false, message: 'Server error during OTP generation' });
  }
};

// @desc    Verify login OTP
// @route   POST /api/auth/verify-login-otp
// @access  Public
exports.verifyLoginOtp = async (req, res) => {
  const { phone, otp } = req.body;
  if (!phone || !otp) {
    return res.status(400).json({ success: false, message: 'Mobile number and OTP are required' });
  }

  try {
    // Validate OTP
    const otpRecord = await prisma.otp.findUnique({
      where: { phone }
    });

    if (!otpRecord) {
      return res.status(400).json({ success: false, message: 'Invalid or expired OTP' });
    }

    // Check if locked out
    if (otpRecord.lockedUntil && otpRecord.lockedUntil > new Date()) {
      const remainingTime = Math.ceil((otpRecord.lockedUntil.getTime() - Date.now()) / (60 * 1000));
      return res.status(429).json({ success: false, message: `Too many failed attempts. Try again in ${remainingTime} minutes.` });
    }

    // Check if expired
    if (otpRecord.expiresAt < new Date()) {
      return res.status(400).json({ success: false, message: 'OTP has expired' });
    }

    // Check if attempts exceeded
    if (otpRecord.attempts >= 5) {
      const lockedUntil = new Date(Date.now() + 15 * 60 * 1000);
      await prisma.otp.update({
        where: { phone },
        data: { lockedUntil }
      });
      return res.status(429).json({ success: false, message: 'Too many verification attempts. Lockout for 15 minutes.' });
    }

    // Verify OTP value hash
    const hashedCandidate = hashOtp(otp);
    if (otpRecord.hashedOtp !== hashedCandidate) {
      const newAttempts = otpRecord.attempts + 1;
      const remaining = 5 - newAttempts;
      
      if (remaining <= 0) {
        const lockedUntil = new Date(Date.now() + 15 * 60 * 1000);
        await prisma.otp.update({
          where: { phone },
          data: { attempts: newAttempts, lockedUntil }
        });
        return res.status(429).json({ success: false, message: 'Too many attempts. Lockout for 15 minutes.' });
      }

      await prisma.otp.update({
        where: { phone },
        data: { attempts: newAttempts }
      });
      return res.status(400).json({ success: false, message: `Invalid OTP. ${remaining} attempts remaining.` });
    }

    // Delete OTP record
    await prisma.otp.delete({ where: { phone } }).catch(() => {});

    // Fetch user
    const user = await prisma.user.findUnique({
      where: { phone }
    });

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (!user.isActive) {
      return res.status(403).json({ success: false, message: 'Account has been deactivated' });
    }

    const token = generateAccessToken(user.id);
    const refreshToken = generateRefreshToken(user.id);
    await saveRefreshToken(user.id, refreshToken);

    const userOut = { _id: user.id, id: user.id, name: user.name, phone: user.phone, role: user.role };

    return res.status(200).json({
      success: true,
      token,
      refreshToken,
      user: userOut
    });
  } catch (err) {
    console.error('verifyLoginOtp error:', err);
    return res.status(500).json({ success: false, message: 'Server error during login verification' });
  }
};
/**
 * POST /api/auth/refresh
 * Issues a new access token from a valid, non-revoked refresh token.
 */
exports.refreshToken = async (req, res) => {
  const { refreshToken } = req.body;
  try {
    let payload;
    try {
      payload = verifyRefreshToken(refreshToken);
    } catch {
      return res.status(401).json({ success: false, message: 'Invalid or expired refresh token' });
    }

    // Check DB — token must exist and not be revoked
    const stored = await prisma.refreshToken.findUnique({ where: { token: refreshToken } });
    if (!stored || stored.revoked || stored.expiresAt < new Date()) {
      return res.status(401).json({ success: false, message: 'Refresh token has been revoked or expired' });
    }

    // Rotate: revoke old, issue new pair
    await prisma.refreshToken.update({ where: { id: stored.id }, data: { revoked: true } });

    const newAccess  = generateAccessToken(payload.sub);
    const newRefresh = generateRefreshToken(payload.sub);
    await saveRefreshToken(payload.sub, newRefresh);

    return res.json({ success: true, token: newAccess, refreshToken: newRefresh });
  } catch (err) {
    logger.error('refreshToken error', { error: err.message });
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

/**
 * POST /api/auth/revoke
 * Revokes ALL refresh tokens for the current user (forced logout from all devices).
 */
exports.revokeSessions = async (req, res) => {
  try {
    await prisma.refreshToken.updateMany({
      where: { userId: req.user.id, revoked: false },
      data:  { revoked: true },
    });
    logger.info('All sessions revoked', { userId: req.user.id });
    return res.json({ success: true, message: 'All sessions revoked' });
  } catch (err) {
    logger.error('revokeSessions error', { error: err.message });
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

/**
 * POST /api/notifications/devices
 * Registers/renews an FCM device token for the current user.
 */
exports.registerDeviceToken = async (req, res) => {
  const { fcmToken, platform } = req.body;
  if (!fcmToken || !platform) {
    return res.status(400).json({ success: false, message: 'fcmToken and platform are required' });
  }

  try {
    await prisma.deviceToken.upsert({
      where: { fcmToken },
      update: { userId: req.user.id, platform },
      create: { fcmToken, platform, userId: req.user.id }
    });

    return res.status(200).json({ success: true, message: 'Device token registered successfully' });
  } catch (err) {
    logger.error('registerDeviceToken error', { error: err.message });
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};
