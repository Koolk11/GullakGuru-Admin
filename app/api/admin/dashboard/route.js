import { NextResponse } from 'next/server';
import { getAdminProfileBySessionToken } from '../../../../src/server/admin/auth/service';
import { getAccessTokenFromRequest } from '../../../../src/server/admin/auth/getAccessTokenFromRequest';
import { getDashboardMetricsForAdmin } from '../../../../src/server/admin/dashboard/service';

export async function GET(request) {
  try {
    const sessionToken = getAccessTokenFromRequest(request);
    const admin = await getAdminProfileBySessionToken(sessionToken);
    if (!admin.ok || !admin.user?.id) {
      return NextResponse.json(
        { error: admin.error || 'Unauthorized access. Please login again.' },
        { status: 401 }
      );
    }

    const result = await getDashboardMetricsForAdmin();
    return NextResponse.json(result);
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: 'Unable to load dashboard right now. Please try again.' },
      { status: 500 }
    );
  }
}
