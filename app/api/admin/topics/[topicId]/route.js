import { NextResponse } from 'next/server';
import { getAdminProfileBySessionToken } from '../../../../../src/server/admin/auth/service';
import { getAccessTokenFromRequest } from '../../../../../src/server/admin/auth/getAccessTokenFromRequest';
import { deleteTopicForAdmin, getTopicDetailForAdmin, updateTopicForAdmin } from '../../../../../src/server/admin/topics/service';

const ensureAdminAuth = async (request) => {
  const sessionToken = getAccessTokenFromRequest(request);
  const admin = await getAdminProfileBySessionToken(sessionToken);
  if (!admin.ok || !admin.user?.id) {
    return { ok: false, response: NextResponse.json({ error: admin.error || 'Unauthorized access. Please login again.' }, { status: 401 }) };
  }
  return { ok: true, admin: admin.user };
};

export async function GET(request, context) {
  try {
    const auth = await ensureAdminAuth(request);
    if (!auth.ok) return auth.response;

    const resolvedParams = await context.params;
    const topicId = String(resolvedParams?.topicId || '').trim();

    const result = await getTopicDetailForAdmin({ topicId });
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status || 400 });
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Unable to load topic details right now. Please try again.' }, { status: 500 });
  }
}

export async function PATCH(request, context) {
  try {
    const auth = await ensureAdminAuth(request);
    if (!auth.ok) return auth.response;

    const payload = await request.json();
    const resolvedParams = await context.params;
    const topicId = String(resolvedParams?.topicId || '').trim();

    const result = await updateTopicForAdmin({
      topicId,
      payload: {
        title: payload?.title,
        description: payload?.description,
        mediaType: payload?.mediaType,
        mediaUrl: payload?.mediaUrl
      }
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error, fieldErrors: result.fieldErrors || {} }, { status: result.status || 400 });
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Unable to update topic right now. Please try again.' }, { status: 500 });
  }
}

export async function DELETE(request, context) {
  try {
    const auth = await ensureAdminAuth(request);
    if (!auth.ok) return auth.response;

    const resolvedParams = await context.params;
    const topicId = String(resolvedParams?.topicId || '').trim();

    const result = await deleteTopicForAdmin({ topicId });
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status || 400 });
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Unable to delete topic right now. Please try again.' }, { status: 500 });
  }
}
