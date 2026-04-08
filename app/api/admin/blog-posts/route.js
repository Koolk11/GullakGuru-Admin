import { NextResponse } from 'next/server';
import { getAdminProfileBySessionToken } from '../../../../src/server/admin/auth/service';
import { getAccessTokenFromRequest } from '../../../../src/server/admin/auth/getAccessTokenFromRequest';
import { createBlogPostForAdmin, listBlogPostsForAdmin } from '../../../../src/server/admin/blog/service';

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
    const pageSize = Number(searchParams.get('pageSize') || '12');

    const result = await listBlogPostsForAdmin({
      query: q,
      page,
      pageSize
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Unable to load blog posts right now. Please try again.' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const auth = await ensureAdminAuth(request);
    if (!auth.ok) return auth.response;

    const payload = await request.json();
    const result = await createBlogPostForAdmin({
      title: payload?.title,
      author: payload?.author,
      googleDocUrl: payload?.googleDocUrl,
      summary: payload?.summary,
      tags: payload?.tags,
      status: payload?.status
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error, fieldErrors: result.fieldErrors || {} }, { status: result.status || 400 });
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Unable to create blog post right now. Please try again.' }, { status: 500 });
  }
}
