import { NextResponse } from 'next/server';
import { updateAdminProfileImageBySessionToken } from '../../../../../src/server/admin/auth/service';
import { uploadProfileImageToCloudinary } from '../../../../../src/server/cloudinary/uploadProfileImage';
import { getAccessTokenFromRequest } from '../../../../../src/server/admin/auth/getAccessTokenFromRequest';

export const runtime = 'nodejs';

const MAX_SIZE_BYTES = 2 * 1024 * 1024;
const VALID_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

export async function POST(request) {
  try {
    const formData = await request.formData();
    const file = formData.get('image');

    if (!file || typeof file === 'string') {
      return NextResponse.json({ error: 'Please select an image file.' }, { status: 400 });
    }

    if (!VALID_MIME_TYPES.has(file.type)) {
      return NextResponse.json({ error: 'Only JPG, PNG, or WEBP images are allowed.' }, { status: 400 });
    }

    if (file.size > MAX_SIZE_BYTES) {
      return NextResponse.json({ error: 'Image size must be 2MB or less.' }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const { secureUrl } = await uploadProfileImageToCloudinary({
      fileBuffer: Buffer.from(bytes),
      mimeType: file.type
    });
    const imageUrl = secureUrl;
    const sessionToken = getAccessTokenFromRequest(request);
    const result = await updateAdminProfileImageBySessionToken(sessionToken, imageUrl);

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status || 400 });
    }

    return NextResponse.json({
      ok: true,
      user: result.user,
      imageUrl,
      message: result.message
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Unable to upload image right now. Please try again.' }, { status: 500 });
  }
}
