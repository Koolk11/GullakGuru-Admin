import { NextResponse } from 'next/server';
import { getAdminProfileBySessionToken } from '../../../../../src/server/admin/auth/service';
import { getAccessTokenFromRequest } from '../../../../../src/server/admin/auth/getAccessTokenFromRequest';
import { uploadTopicMediaToCloudinary } from '../../../../../src/server/cloudinary/uploadTopicMedia';

export const runtime = 'nodejs';

const IMAGE_MAX_SIZE_BYTES = 5 * 1024 * 1024;
const VIDEO_MAX_SIZE_BYTES = 25 * 1024 * 1024;

const ensureAdminAuth = async (request) => {
  const sessionToken = getAccessTokenFromRequest(request);
  const admin = await getAdminProfileBySessionToken(sessionToken);
  if (!admin.ok || !admin.user?.id) {
    return { ok: false, response: NextResponse.json({ error: admin.error || 'Unauthorized access. Please login again.' }, { status: 401 }) };
  }
  return { ok: true, admin: admin.user };
};

export async function POST(request) {
  try {
    const auth = await ensureAdminAuth(request);
    if (!auth.ok) return auth.response;

    const formData = await request.formData();
    const file = formData.get('media');
    const mediaType = String(formData.get('mediaType') || '').trim().toLowerCase();

    if (!file || typeof file === 'string') {
      return NextResponse.json({ error: 'Please upload a media file.', fieldErrors: { mediaUrl: 'Please upload a media file.' } }, { status: 400 });
    }

    if (!['image', 'video'].includes(mediaType)) {
      return NextResponse.json({ error: 'Media type must be image or video.' }, { status: 400 });
    }

    if (mediaType === 'image' && !String(file.type || '').startsWith('image/')) {
      return NextResponse.json({ error: 'Please upload a valid image file.', fieldErrors: { mediaUrl: 'Please upload a valid image file.' } }, { status: 400 });
    }

    if (mediaType === 'video' && !String(file.type || '').startsWith('video/')) {
      return NextResponse.json({ error: 'Please upload a valid video file.', fieldErrors: { mediaUrl: 'Please upload a valid video file.' } }, { status: 400 });
    }

    const maxSize = mediaType === 'video' ? VIDEO_MAX_SIZE_BYTES : IMAGE_MAX_SIZE_BYTES;
    if (file.size > maxSize) {
      return NextResponse.json(
        {
          error: mediaType === 'video' ? 'Video size must be 25MB or less.' : 'Image size must be 5MB or less.',
          fieldErrors: {
            mediaUrl: mediaType === 'video' ? 'Video size must be 25MB or less.' : 'Image size must be 5MB or less.'
          }
        },
        { status: 400 }
      );
    }

    const bytes = await file.arrayBuffer();
    const uploaded = await uploadTopicMediaToCloudinary({
      fileBuffer: Buffer.from(bytes),
      mediaType
    });

    return NextResponse.json({
      ok: true,
      mediaUrl: uploaded.secureUrl,
      message: mediaType === 'video' ? 'Video uploaded successfully.' : 'Image uploaded successfully.'
    });
  } catch (error) {
    console.error(error);
    const message = String(error?.message || '');
    if (message.includes('Cloudinary configuration is incomplete')) {
      return NextResponse.json({ error: 'Media upload is not configured on server. Please contact support.' }, { status: 500 });
    }
    return NextResponse.json({ error: 'Unable to upload media right now. Please try again.' }, { status: 500 });
  }
}
