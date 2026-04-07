import { NextResponse } from 'next/server';
import { getAdminProfileBySessionToken } from '../../../../src/server/admin/auth/service';
import { getAccessTokenFromRequest } from '../../../../src/server/admin/auth/getAccessTokenFromRequest';
import { listStudentContactReportsForAdmin } from '../../../../src/server/web/contact/service';

export async function GET(request) {
  try {
    const sessionToken = getAccessTokenFromRequest(request);
    const admin = await getAdminProfileBySessionToken(sessionToken);
    if (!admin.ok || !admin.user?.id) {
      return NextResponse.json({ error: admin.error || 'Unauthorized access. Please login again.' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const q = searchParams.get('q') || '';
    const page = Number(searchParams.get('page') || '1');
    const pageSize = Number(searchParams.get('pageSize') || '10');

    const result = await listStudentContactReportsForAdmin({
      query: q,
      page,
      pageSize
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Unable to load reports right now. Please try again.' }, { status: 500 });
  }
}
