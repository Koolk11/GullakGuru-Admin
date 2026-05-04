import { NextResponse } from 'next/server';
import { getAdminProfileBySessionToken } from '../../../../src/server/admin/auth/service';
import { getAccessTokenFromRequest } from '../../../../src/server/admin/auth/getAccessTokenFromRequest';
import { getDashboardMetricsForAdmin } from '../../../../src/server/admin/dashboard/service';

export async function GET(request) {
  const routeStart = Date.now();
  try {
    const authStart = Date.now();
    const sessionToken = getAccessTokenFromRequest(request);
    const admin = await getAdminProfileBySessionToken(sessionToken);
    const authDurationMs = Date.now() - authStart;
    if (!admin.ok || !admin.user?.id) {
      return NextResponse.json(
        { error: admin.error || 'Unauthorized access. Please login again.' },
        { status: 401 }
      );
    }

    const metricsStart = Date.now();
    const { data: result, cacheHit } = await getDashboardMetricsForAdmin();
    const metricsDurationMs = Date.now() - metricsStart;
    const totalDurationMs = Date.now() - routeStart;

    const response = NextResponse.json(result);
    response.headers.set(
      'Server-Timing',
      `auth;dur=${authDurationMs},metrics;dur=${metricsDurationMs},total;dur=${totalDurationMs}`
    );
    response.headers.set('X-Dashboard-Cache', cacheHit ? 'HIT' : 'MISS');
    return response;
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: 'Unable to load dashboard right now. Please try again.' },
      { status: 500 }
    );
  }
}
