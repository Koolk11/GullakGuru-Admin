import { v2 as cloudinary } from 'cloudinary';

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

const hasCloudinaryConfig = () =>
  Boolean(process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET);

export const uploadTopicMediaToCloudinary = ({ fileBuffer, mediaType }) =>
  new Promise((resolve, reject) => {
    if (!hasCloudinaryConfig()) {
      reject(new Error('Cloudinary configuration is incomplete'));
      return;
    }

    const safeMediaType = String(mediaType || '').toLowerCase() === 'video' ? 'video' : 'image';
    const folder =
      safeMediaType === 'video'
        ? process.env.CLOUDINARY_TOPIC_VIDEO_FOLDER || 'gullakguru/topics/videos'
        : process.env.CLOUDINARY_TOPIC_IMAGE_FOLDER || 'gullakguru/topics/images';

    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: safeMediaType,
        overwrite: false
      },
      (error, result) => {
        if (error) {
          reject(error);
          return;
        }

        if (!result?.secure_url) {
          reject(new Error('Cloudinary did not return a valid media URL'));
          return;
        }

        resolve({
          secureUrl: result.secure_url,
          publicId: result.public_id || ''
        });
      }
    );

    uploadStream.end(fileBuffer);
  });
