const cloudinary = require('cloudinary').v2;
const path = require('path');
const fs = require('fs');

const CLOUD_NAME = process.env.CLOUDINARY_CLOUD_NAME;
const API_KEY = process.env.CLOUDINARY_API_KEY;
const API_SECRET = process.env.CLOUDINARY_API_SECRET;

let isCloudinaryConfigured = false;

if (CLOUD_NAME && API_KEY && API_SECRET) {
  cloudinary.config({
    cloud_name: CLOUD_NAME,
    api_key: API_KEY,
    api_secret: API_SECRET
  });
  isCloudinaryConfigured = true;
} else {
  console.warn('Cloudinary environment variables are missing. Falling back to local file storage.');
}

/**
 * Uploads a file buffer to Cloudinary, falling back to local storage if not configured
 * @param {Buffer} buffer The file buffer
 * @param {String} originalName The original file name
 * @param {String} userId The user's ID for prefixing
 * @param {String} mimeType The file mime type
 * @returns {Promise<String>} The public URL of the uploaded asset
 */
async function uploadFile(buffer, originalName, userId, mimeType) {
  if (isCloudinaryConfigured) {
    try {
      const publicId = `avatar-${userId}-${Date.now()}`;
      
      // Upload using stream to Cloudinary
      const uploadStream = () => {
        return new Promise((resolve, reject) => {
          const stream = cloudinary.uploader.upload_stream(
            {
              folder: 'rda-avatars',
              public_id: publicId,
              resource_type: 'image'
            },
            (error, result) => {
              if (error) return reject(error);
              resolve(result.secure_url);
            }
          );
          stream.end(buffer);
        });
      };
      
      const url = await uploadStream();
      return url;
    } catch (e) {
      console.warn('Cloudinary upload failed. Falling back to local upload:', e.message);
    }
  }

  // Local fallback: Save to public uploads directory
  const ext = path.extname(originalName);
  const fileName = `avatar-${userId}-${Date.now()}${ext}`;
  const uploadDir = path.join(__dirname, '..', '..', 'uploads');
  
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }
  
  const filePath = path.join(uploadDir, fileName);
  fs.writeFileSync(filePath, buffer);
  
  const baseUrl = process.env.BACKEND_URL || 'http://localhost:5000';
  return `${baseUrl}/uploads/${fileName}`;
}

module.exports = {
  uploadFile
};
