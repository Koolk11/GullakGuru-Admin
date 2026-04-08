import { NextResponse } from 'next/server';
import { getAdminProfileBySessionToken } from '../../../../src/server/admin/auth/service';
import { getAccessTokenFromRequest } from '../../../../src/server/admin/auth/getAccessTokenFromRequest';
import { createTopicForAdmin, listTopicsForAdmin } from '../../../../src/server/admin/topics/service';

const ensureAdminAuth = async (request) => {
  const sessionToken = getAccessTokenFromRequest(request);
  const admin = await getAdminProfileBySessionToken(sessionToken);
  if (!admin.ok || !admin.user?.id) {
    return { ok: false, response: NextResponse.json({ error: admin.error || 'Unauthorized access. Please login again.' }, { status: 401 }) };
  }
  return { ok: true, admin: admin.user };
};

export async function GET(request) {
  try {
    const auth = await ensureAdminAuth(request);
    if (!auth.ok) return auth.response;

    const { searchParams } = new URL(request.url);
    const q = searchParams.get('q') || '';
    const page = Number(searchParams.get('page') || '1');
    const pageSize = Number(searchParams.get('pageSize') || '10');

    const result = await listTopicsForAdmin({
      query: q,
      page,
      pageSize
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Unable to load topics right now. Please try again.' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const auth = await ensureAdminAuth(request);
    if (!auth.ok) return auth.response;

    const payload = await request.json();
    const result = await createTopicForAdmin({
      title: payload?.title,
      description: payload?.description,
      mediaType: payload?.mediaType,
      mediaUrl: payload?.mediaUrl
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error, fieldErrors: result.fieldErrors || {} }, { status: result.status || 400 });
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Unable to add topic right now. Please try again.' }, { status: 500 });
  }
}
