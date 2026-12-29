import { v2 as cloudinary } from 'cloudinary';
import { Readable } from 'node:stream';

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true
});

export function uploadObject(buffer, publicId, mimeType) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream({
      resource_type: 'raw',
      type: 'authenticated',
      public_id: publicId,
      overwrite: false,
      context: { mimeType }
    }, (error, result) => error ? reject(error) : resolve(result));
    Readable.from(buffer).pipe(stream);
  });
}

export async function deleteObject(publicId) {
  if (!publicId) return;
  await cloudinary.uploader.destroy(publicId, { resource_type: 'raw', type: 'authenticated', invalidate: true });
}

export function objectUrl(publicId, attachment = true) {
  return cloudinary.url(publicId, {
    resource_type: 'raw',
    type: 'authenticated',
    sign_url: true,
    secure: true,
    flags: attachment ? 'attachment' : undefined,
    expires_at: Math.floor(Date.now() / 1000) + 300
  });
}
