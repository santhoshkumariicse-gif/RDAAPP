/**
 * Hardened upload middleware.
 *
 * Checks (in order):
 * 1. Authenticated user
 * 2. MIME type whitelist
 * 3. File extension whitelist
 * 4. 1 MB size limit (enforced by multer)
 * 5. Filename sanitisation (UUID rename)
 * 6. Magic-byte (deep-inspection) validation
 * 7. Optional malware-scan hook (placeholder — integrate clamav when ready)
 */
'use strict';

const multer  = require('multer');
const path    = require('path');
const { v4: uuidv4 } = require('uuid');
const fileType = require('file-type');
const logger  = require('../utils/logger');

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const ALLOWED_EXT_REGEX  = /\.(jpe?g|png|webp)$/i;
const MAX_FILE_SIZE      = parseInt(process.env.MAX_UPLOAD_BYTES || String(1 * 1024 * 1024), 10); // 1MB default

// ──────────────────────────────────────────────────────────────────────────────
// Multer: memory storage + pre-filter
// ──────────────────────────────────────────────────────────────────────────────

const fileFilter = (req, file, cb) => {
  if (!req.user || !req.user.id) {
    return cb(new Error('Authentication required for file upload'), false);
  }

  const mimeOk = ALLOWED_MIME_TYPES.has(file.mimetype);
  const ext    = path.extname(file.originalname || '').toLowerCase();
  const extOk  = ALLOWED_EXT_REGEX.test(ext);

  if (!mimeOk || !extOk) {
    return cb(new Error('Only JPG, PNG, and WEBP images are allowed'), false);
  }

  // Sanitise filename: replace original with a UUID to prevent path traversal
  file.originalname = `${uuidv4()}${ext}`;

  cb(null, true);
};

const upload = multer({
  storage: multer.memoryStorage(),
  fileFilter,
  limits: { fileSize: MAX_FILE_SIZE },
});

const handleUpload = (req, res, next) => {
  const uploadSingle = upload.single('avatar');
  uploadSingle(req, res, (err) => {
    if (err) {
      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return res.status(400).json({
            success: false,
            message: `File size exceeds the limit of ${MAX_FILE_SIZE / (1024 * 1024)}MB.`,
          });
        }
        return res.status(400).json({ success: false, message: err.message });
      }
      return res.status(400).json({ success: false, message: err.message });
    }
    next();
  });
};

// ──────────────────────────────────────────────────────────────────────────────
// Deep magic-byte validation
// ──────────────────────────────────────────────────────────────────────────────

const validateMagicBytes = async (req, res, next) => {
  if (!req.file || !req.file.buffer) return next();

  try {
    const typeInfo = await fileType.fromBuffer(req.file.buffer);
    if (!typeInfo || !ALLOWED_MIME_TYPES.has(typeInfo.mime)) {
      logger.warn('Upload rejected: magic-byte mismatch', {
        userId: req.user?.id,
        detected: typeInfo?.mime ?? 'unknown',
      });
      return res.status(400).json({
        success: false,
        message: 'File content does not match its declared type.',
      });
    }

    // Extension matching check
    const currentExt = path.extname(req.file.originalname).toLowerCase();
    const detectedExt = `.${typeInfo.ext}`;
    const isEquivalent = (currentExt === '.jpg' && detectedExt === '.jpg') ||
                         (currentExt === '.jpeg' && detectedExt === '.jpg') ||
                         (currentExt === '.png' && detectedExt === '.png') ||
                         (currentExt === '.webp' && detectedExt === '.webp');
    
    if (!isEquivalent) {
      logger.warn('Upload rejected: extension-mime mismatch', {
        userId: req.user?.id,
        extension: currentExt,
        detected: detectedExt,
      });
      return res.status(400).json({
        success: false,
        message: 'File extension does not match its actual format.',
      });
    }

    // ── Malware scan hook (placeholder) ────────────────────────────────────
    // TODO: pipe req.file.buffer through a clamav TCP socket here once
    // a ClamAV instance is available in the environment.
    // Example integration: https://github.com/NieBin/clamscan
    // ────────────────────────────────────────────────────────────────────────

    next();
  } catch (err) {
    logger.error('Magic-byte validation error', { error: err.message });
    return res.status(500).json({ success: false, message: 'Server error during file inspection' });
  }
};

module.exports = { upload, handleUpload, validateMagicBytes };
