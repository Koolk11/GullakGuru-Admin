import { NextResponse } from 'next/server';
import { getAdminProfileBySessionToken } from '../../../../src/server/admin/auth/service';
import { getAccessTokenFromRequest } from '../../../../src/server/admin/auth/getAccessTokenFromRequest';
import { listQuizzesForAdmin } from '../../../../src/server/admin/quizzes/service';
import { getOrSetTtlCache } from '../../../../src/server/shared/requestCache';

const ensureAdminAuth = async (request) => {
  const sessionToken = getAccessTokenFromRequest(request);
  const admin = await getAdminProfileBySessionToken(sessionToken);
  if (!admin.ok || !admin.user?.id) {
    return { ok: false, response: NextResponse.json({ error: admin.error || 'Unauthorized access. Please login again.' }, { status: 401 }) };
  }
  return { ok: true, admin: admin.user };
};
const CACHE_TTL_MS = 20 * 1000;

export async function GET(request) {
  const routeStart = Date.now();
  try {
    const authStart = Date.now();
    const auth = await ensureAdminAuth(request);
    const authDurationMs = Date.now() - authStart;
    if (!auth.ok) return auth.response;

    const dataStart = Date.now();
    const cacheKey = `admin:${auth.admin.id}:quizzes`;
    const { value: result, hit } = await getOrSetTtlCache({
      namespace: 'admin-quizzes-list',
      key: cacheKey,
      ttlMs: CACHE_TTL_MS,
      producer: () => listQuizzesForAdmin()
    });
    const dataDurationMs = Date.now() - dataStart;

    const response = NextResponse.json(result);
    response.headers.set('Server-Timing', `auth;dur=${authDurationMs},data;dur=${dataDurationMs},total;dur=${Date.now() - routeStart}`);
    response.headers.set('X-Admin-Cache', hit ? 'HIT' : 'MISS');
    return response;
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Unable to load quizzes right now. Please try again.' }, { status: 500 });
  }
}
