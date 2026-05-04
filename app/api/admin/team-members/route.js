import { NextResponse } from 'next/server';
import { getAdminProfileBySessionToken } from '../../../../src/server/admin/auth/service';
import { getAccessTokenFromRequest } from '../../../../src/server/admin/auth/getAccessTokenFromRequest';
import { uploadTeamMemberImageToCloudinary } from '../../../../src/server/cloudinary/uploadTeamMemberImage';
import { createTeamMemberForAdmin, listTeamMembersForAdmin } from '../../../../src/server/admin/team/service';
import { getOrSetTtlCache } from '../../../../src/server/shared/requestCache';

export const runtime = 'nodejs';
const CACHE_TTL_MS = 20 * 1000;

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

export async function GET(request) {
  const routeStart = Date.now();
  try {
    const authStart = Date.now();
    const auth = await ensureAdminAuth(request);
    const authDurationMs = Date.now() - authStart;
    if (!auth.ok) return auth.response;

    const dataStart = Date.now();
    const cacheKey = `admin:${auth.admin.id}:team-members`;
    const { value: result, hit } = await getOrSetTtlCache({
      namespace: 'admin-team-members-list',
      key: cacheKey,
      ttlMs: CACHE_TTL_MS,
      producer: () => listTeamMembersForAdmin()
    });
    const dataDurationMs = Date.now() - dataStart;

    const response = NextResponse.json(result);
    response.headers.set('Server-Timing', `auth;dur=${authDurationMs},data;dur=${dataDurationMs},total;dur=${Date.now() - routeStart}`);
    response.headers.set('X-Admin-Cache', hit ? 'HIT' : 'MISS');
    return response;
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Unable to load team members right now. Please try again.' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const auth = await ensureAdminAuth(request);
    if (!auth.ok) return auth.response;

    const formData = await request.formData();
    const file = formData.get('image');
    if (!file || typeof file === 'string') {
      return NextResponse.json({ error: 'Please upload a member photo.', fieldErrors: { image: 'Please upload a member photo.' } }, { status: 400 });
    }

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

    const result = await createTeamMemberForAdmin({
      name: String(formData.get('name') || ''),
      role: String(formData.get('role') || ''),
      bio: String(formData.get('bio') || ''),
      order: String(formData.get('order') || ''),
      photoUrl: uploaded.secureUrl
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
    return NextResponse.json({ error: 'Unable to add team member right now. Please try again.' }, { status: 500 });
  }
}
