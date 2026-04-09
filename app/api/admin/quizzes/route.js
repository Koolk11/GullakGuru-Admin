import { NextResponse } from 'next/server';
import { getAdminProfileBySessionToken } from '../../../../src/server/admin/auth/service';
import { getAccessTokenFromRequest } from '../../../../src/server/admin/auth/getAccessTokenFromRequest';
import { listQuizzesForAdmin } from '../../../../src/server/admin/quizzes/service';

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

    const result = await listQuizzesForAdmin();
    return NextResponse.json(result);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Unable to load quizzes right now. Please try again.' }, { status: 500 });
  }
}
