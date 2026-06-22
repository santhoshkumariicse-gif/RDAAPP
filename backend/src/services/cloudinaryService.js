import { v2 as cloudinary } from "cloudinary";
import { cloudinaryEnabled, env } from "../config/env.js";

if (cloudinaryEnabled) {
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
  });
}

export async function uploadFromBase64(base64, folder = "loadmatch") {
  if (!cloudinaryEnabled) {
    const err = new Error("Cloudinary not configured");
    err.status = 503;
    throw err;
  }
  const result = await cloudinary.uploader.upload(base64, {
    folder,
    resource_type: "auto",
  });
  return { url: result.secure_url, publicId: result.public_id };
}
