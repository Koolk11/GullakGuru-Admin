import { NextResponse } from 'next/server';
import { getAdminProfileBySessionToken } from '../../../../../src/server/admin/auth/service';
import { getAccessTokenFromRequest } from '../../../../../src/server/admin/auth/getAccessTokenFromRequest';
import { deleteBlogPostForAdmin, updateBlogPostForAdmin } from '../../../../../src/server/admin/blog/service';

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

    const payload = await request.json();
    const resolvedParams = await context.params;
    const postId = String(resolvedParams?.postId || '').trim();

    const result = await updateBlogPostForAdmin({
      postId,
      payload: {
        title: payload?.title,
        author: payload?.author,
        googleDocUrl: payload?.googleDocUrl,
        summary: payload?.summary,
        tags: payload?.tags,
        status: payload?.status
      }
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error, fieldErrors: result.fieldErrors || {} }, { status: result.status || 400 });
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Unable to update blog post right now. Please try again.' }, { status: 500 });
  }
}

export async function DELETE(request, context) {
  try {
    const auth = await ensureAdminAuth(request);
    if (!auth.ok) return auth.response;

    const resolvedParams = await context.params;
    const postId = String(resolvedParams?.postId || '').trim();

    const result = await deleteBlogPostForAdmin({ postId });
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status || 400 });
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Unable to delete blog post right now. Please try again.' }, { status: 500 });
  }
}
