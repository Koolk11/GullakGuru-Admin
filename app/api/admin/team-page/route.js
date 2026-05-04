import { NextResponse } from 'next/server';
import { getAdminProfileBySessionToken } from '../../../../src/server/admin/auth/service';
import { getAccessTokenFromRequest } from '../../../../src/server/admin/auth/getAccessTokenFromRequest';
import { getTeamPageDraftForAdmin, saveTeamPageDraftForAdmin } from '../../../../src/server/admin/team/service';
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
    const cacheKey = `admin:${auth.admin.id}:team-page-draft`;
    const { value: result, hit } = await getOrSetTtlCache({
      namespace: 'admin-team-page-draft',
      key: cacheKey,
      ttlMs: CACHE_TTL_MS,
      producer: () => getTeamPageDraftForAdmin()
    });
    const dataDurationMs = Date.now() - dataStart;

    const response = NextResponse.json(result);
    response.headers.set('Server-Timing', `auth;dur=${authDurationMs},data;dur=${dataDurationMs},total;dur=${Date.now() - routeStart}`);
    response.headers.set('X-Admin-Cache', hit ? 'HIT' : 'MISS');
    return response;
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Unable to load team page content right now. Please try again.' }, { status: 500 });
  }
}

export async function PATCH(request) {
  try {
    const auth = await ensureAdminAuth(request);
    if (!auth.ok) return auth.response;

    const payload = await request.json();
    const result = await saveTeamPageDraftForAdmin({
      heroTitle: payload?.heroTitle,
      heroDescription: payload?.heroDescription
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error, fieldErrors: result.fieldErrors || {} }, { status: result.status || 400 });
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Unable to save team page draft right now. Please try again.' }, { status: 500 });
  }
}
