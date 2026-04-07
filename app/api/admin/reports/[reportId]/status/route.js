import { NextResponse } from 'next/server';
import { getAdminProfileBySessionToken } from '../../../../../../src/server/admin/auth/service';
import { getAccessTokenFromRequest } from '../../../../../../src/server/admin/auth/getAccessTokenFromRequest';
import { updateStudentContactReportStatusForAdmin } from '../../../../../../src/server/web/contact/service';

export async function PATCH(request, context) {
  try {
    const sessionToken = getAccessTokenFromRequest(request);
    const admin = await getAdminProfileBySessionToken(sessionToken);
    if (!admin.ok || !admin.user?.id) {
      return NextResponse.json({ error: admin.error || 'Unauthorized access. Please login again.' }, { status: 401 });
    }

    const payload = await request.json();
    const status = String(payload?.status || '').trim().toUpperCase();
    if (!['PENDING', 'RESPONDED'].includes(status)) {
      return NextResponse.json({ error: 'Invalid status. Use PENDING or RESPONDED.' }, { status: 400 });
    }

    const resolvedParams = await context.params;
    const reportId = String(resolvedParams?.reportId || '').trim();
    const result = await updateStudentContactReportStatusForAdmin({
      reportId,
      adminId: admin.user.id,
      status
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status || 400 });
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Unable to update report status right now. Please try again.' }, { status: 500 });
  }
}
