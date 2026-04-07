import { NextResponse } from 'next/server';
import { getAdminProfileBySessionToken } from '../../../../../src/server/admin/auth/service';
import { getAccessTokenFromRequest } from '../../../../../src/server/admin/auth/getAccessTokenFromRequest';
import { uploadTeamMemberImageToCloudinary } from '../../../../../src/server/cloudinary/uploadTeamMemberImage';
import { deleteTeamMemberForAdmin, updateTeamMemberForAdmin } from '../../../../../src/server/admin/team/service';

export const runtime = 'nodejs';

const MAX_SIZE_BYTES = 2 * 1024 * 1024;
const VALID_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

const ensureAdminAuth = async (request) => {
  const sessionToken = getAccessTokenFromRequest(request);
  const admin = await getAdminProfileBySessionToken(sessionToken);
  if (!admin.ok || !admin.user?.id) {
    return { ok: false, response: NextResponse.json({ error: admin.error || 'Unauthorized access. Please login again.' }, { status: 401 }) };
  }
  return { ok: true, admin: admin.user };
};

export async function PATCH(request, context) {
  try {
    const auth = await ensureAdminAuth(request);
    if (!auth.ok) return auth.response;

    const resolvedParams = await context.params;
    const memberId = String(resolvedParams?.memberId || '').trim();
    const formData = await request.formData();

    let photoUrl = '';
    const file = formData.get('image');
    if (file && typeof file !== 'string') {
      if (!VALID_MIME_TYPES.has(file.type)) {
        return NextResponse.json({ error: 'Only JPG, PNG, or WEBP images are allowed.', fieldErrors: { image: 'Only JPG, PNG, or WEBP images are allowed.' } }, { status: 400 });
      }
      if (file.size > MAX_SIZE_BYTES) {
        return NextResponse.json({ error: 'Image size must be 2MB or less.', fieldErrors: { image: 'Image size must be 2MB or less.' } }, { status: 400 });
      }

      const bytes = await file.arrayBuffer();
      const uploaded = await uploadTeamMemberImageToCloudinary({
        fileBuffer: Buffer.from(bytes),
        mimeType: file.type
      });
      photoUrl = uploaded.secureUrl;
    }

    const result = await updateTeamMemberForAdmin({
      memberId,
      payload: {
        name: String(formData.get('name') || ''),
        role: String(formData.get('role') || ''),
        bio: String(formData.get('bio') || ''),
        order: String(formData.get('order') || ''),
        ...(photoUrl ? { photoUrl } : {})
      }
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error, fieldErrors: result.fieldErrors || {} }, { status: result.status || 400 });
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error(error);
    const message = String(error?.message || '');
    if (message.includes('Cloudinary configuration is incomplete')) {
      return NextResponse.json({ error: 'Image upload is not configured on server. Please contact support.' }, { status: 500 });
    }
    return NextResponse.json({ error: 'Unable to update team member right now. Please try again.' }, { status: 500 });
  }
}

export async function DELETE(request, context) {
  try {
    const auth = await ensureAdminAuth(request);
    if (!auth.ok) return auth.response;

    const resolvedParams = await context.params;
    const memberId = String(resolvedParams?.memberId || '').trim();
    const result = await deleteTeamMemberForAdmin({ memberId });

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status || 400 });
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Unable to delete team member right now. Please try again.' }, { status: 500 });
  }
}
