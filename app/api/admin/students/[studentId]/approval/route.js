import { NextResponse } from 'next/server';
import { getAdminProfileBySessionToken } from '../../../../../../src/server/admin/auth/service';
import { getAccessTokenFromRequest } from '../../../../../../src/server/admin/auth/getAccessTokenFromRequest';
import { reviewStudentAccount } from '../../../../../../src/server/web/auth/service';

export async function PATCH(request, context) {
  try {
    const sessionToken = getAccessTokenFromRequest(request);
    const admin = await getAdminProfileBySessionToken(sessionToken);
    if (!admin.ok || !admin.user?.id) {
      return NextResponse.json({ error: admin.error || 'Unauthorized access. Please login again.' }, { status: 401 });
    }

    const resolvedParams = await context.params;
    const studentId = String(resolvedParams?.studentId || '').trim();
    if (!studentId) {
      return NextResponse.json({ error: 'Student id is required.' }, { status: 400 });
    }

    const payload = await request.json();
    const result = await reviewStudentAccount({
      studentId,
      status: payload?.status,
      reviewNote: payload?.reviewNote,
      reviewedByAdminId: admin.user.id
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status || 400 });
    }

    return NextResponse.json(result);
  } catch (error) {
    if (error?.code === 'P2025') {
      return NextResponse.json({ error: 'Student account not found.' }, { status: 404 });
    }
    console.error(error);
    return NextResponse.json({ error: 'Unable to update approval right now. Please try again.' }, { status: 500 });
  }
}
