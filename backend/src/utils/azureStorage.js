const { BlobServiceClient } = require('@azure/storage-blob');
const path = require('path');

const AZURE_STORAGE_CONNECTION_STRING = process.env.AZURE_STORAGE_CONNECTION_STRING || 'DefaultEndpointsProtocol=https;AccountName=placeholder;AccountKey=placeholder;EndpointSuffix=core.windows.net';
const CONTAINER_NAME = process.env.AZURE_STORAGE_CONTAINER_NAME || 'avatars';

let blobServiceClient;
let containerClient;

try {
  blobServiceClient = BlobServiceClient.fromConnectionString(AZURE_STORAGE_CONNECTION_STRING);
  containerClient = blobServiceClient.getContainerClient(CONTAINER_NAME);
} catch (e) {
  console.warn('Azure Storage Connection String is invalid or missing. Blob uploads will fail.');
}

/**
 * Uploads a file buffer to Azure Blob Storage
 * @param {Buffer} buffer The file buffer
 * @param {String} originalName The original file name
 * @param {String} userId The user's ID for prefixing
 * @param {String} mimeType The file mime type
 * @returns {Promise<String>} The public URL of the uploaded blob
 */
async function uploadToAzure(buffer, originalName, userId, mimeType) {
  if (!containerClient) {
    throw new Error('Azure Blob Storage is not configured.');
  }

  // Ensure container exists
  const exists = await containerClient.exists();
  if (!exists) {
    await containerClient.create({ access: 'blob' }); // public read access for blobs
  }

  const ext = path.extname(originalName);
  const blobName = `avatar-${userId}-${Date.now()}${ext}`;
  const blockBlobClient = containerClient.getBlockBlobClient(blobName);

  await blockBlobClient.uploadData(buffer, {
    blobHTTPHeaders: { blobContentType: mimeType }
  });

  return blockBlobClient.url;
}

module.exports = {
  uploadToAzure
};
