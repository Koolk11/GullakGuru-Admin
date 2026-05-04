import { NextResponse } from 'next/server';
import { getAdminProfileBySessionToken } from '../../../../src/server/admin/auth/service';
import { getAccessTokenFromRequest } from '../../../../src/server/admin/auth/getAccessTokenFromRequest';
import { listStudentContactReportsForAdmin } from '../../../../src/server/web/contact/service';
import { getOrSetTtlCache } from '../../../../src/server/shared/requestCache';

const CACHE_TTL_MS = 20 * 1000;

export async function GET(request) {
  const routeStart = Date.now();
  try {
    const authStart = Date.now();
    const sessionToken = getAccessTokenFromRequest(request);
    const admin = await getAdminProfileBySessionToken(sessionToken);
    const authDurationMs = Date.now() - authStart;
    if (!admin.ok || !admin.user?.id) {
      return NextResponse.json({ error: admin.error || 'Unauthorized access. Please login again.' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const q = searchParams.get('q') || '';
    const page = Number(searchParams.get('page') || '1');
    const pageSize = Number(searchParams.get('pageSize') || '10');

    const dataStart = Date.now();
    const cacheKey = `admin:${admin.user.id}:q:${q}:page:${page}:pageSize:${pageSize}`;
    const { value: result, hit } = await getOrSetTtlCache({
      namespace: 'admin-reports-list',
      key: cacheKey,
      ttlMs: CACHE_TTL_MS,
      producer: () =>
        listStudentContactReportsForAdmin({
          query: q,
          page,
          pageSize
        })
    });
    const dataDurationMs = Date.now() - dataStart;

    const response = NextResponse.json(result);
    response.headers.set('Server-Timing', `auth;dur=${authDurationMs},data;dur=${dataDurationMs},total;dur=${Date.now() - routeStart}`);
    response.headers.set('X-Admin-Cache', hit ? 'HIT' : 'MISS');
    return response;
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Unable to load reports right now. Please try again.' }, { status: 500 });
  }
}
