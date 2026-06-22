const multer = require('multer');
const path = require('path');
const fileType = require('file-type');

// Use memory storage for Azure Blob uploads
const storage = multer.memoryStorage();

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const ALLOWED_EXT_REGEX = /\.(jpe?g|png|webp)$/i;

const fileFilter = (req, file, cb) => {
  if (!req.user || !req.user.id) {
    cb(new Error('Authentication required for avatar upload'), false);
    return;
  }

  const mimeOk = ALLOWED_MIME_TYPES.has(file.mimetype);
  const extOk = ALLOWED_EXT_REGEX.test(path.extname(file.originalname || ''));

  if (mimeOk && extOk) {
    cb(null, true);
  } else {
    cb(new Error('Only JPG, PNG, and WEBP images are allowed'), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 1 * 1024 * 1024, // 1MB limit
  },
});

const validateMagicBytes = async (req, res, next) => {
  if (!req.file || !req.file.buffer) {
    return next();
  }

  try {
    const typeInfo = await fileType.fromBuffer(req.file.buffer);
    if (!typeInfo || !ALLOWED_MIME_TYPES.has(typeInfo.mime)) {
      return res.status(400).json({ success: false, message: 'Invalid file content. Deep inspection failed.' });
    }
    next();
  } catch (err) {
    console.error('Magic byte validation error:', err);
    return res.status(500).json({ success: false, message: 'Server error during file inspection' });
  }
};

module.exports = { upload, validateMagicBytes };
