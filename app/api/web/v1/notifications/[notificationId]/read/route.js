import { NextResponse } from 'next/server';
import { getStudentProfileBySessionToken } from '../../../../../../../src/server/web/auth/service';
import { getStudentAccessTokenFromRequest } from '../../../../../../../src/server/web/auth/getAccessTokenFromRequest';
import { markStudentNotificationRead } from '../../../../../../../src/server/web/notifications/service';

export const runtime = 'nodejs';

export async function PATCH(request, { params }) {
  try {
    const sessionToken = getStudentAccessTokenFromRequest(request);
    const auth = await getStudentProfileBySessionToken(sessionToken);

    if (!auth.ok || !auth.student?.id) {
      return NextResponse.json({ error: auth.error || 'Unauthorized access. Please login again.' }, { status: auth.status || 401 });
    }

    const resolvedParams = await params;
    const result = await markStudentNotificationRead({
      studentId: auth.student.id,
      notificationId: resolvedParams?.notificationId
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status || 400 });
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Unable to mark notification as read right now. Please try again.' }, { status: 500 });
  }
}
