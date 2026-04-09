import { NextResponse } from 'next/server';
import { getAdminProfileBySessionToken } from '../../../../../src/server/admin/auth/service';
import { getAccessTokenFromRequest } from '../../../../../src/server/admin/auth/getAccessTokenFromRequest';
import { deleteQuizForAdmin } from '../../../../../src/server/admin/quizzes/service';

const ensureAdminAuth = async (request) => {
  const sessionToken = getAccessTokenFromRequest(request);
  const admin = await getAdminProfileBySessionToken(sessionToken);
  if (!admin.ok || !admin.user?.id) {
    return {
      ok: false,
      response: NextResponse.json({ error: admin.error || 'Unauthorized access. Please login again.' }, { status: 401 })
    };
  }
  return { ok: true, admin: admin.user };
};

export async function DELETE(request, context) {
  try {
    const auth = await ensureAdminAuth(request);
    if (!auth.ok) return auth.response;

    const resolvedParams = await context.params;
    const quizId = String(resolvedParams?.quizId || '').trim();

    const result = await deleteQuizForAdmin({ quizId });
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status || 400 });
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Unable to delete quiz right now. Please try again.' }, { status: 500 });
  }
}
