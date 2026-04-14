import { NextResponse } from 'next/server';
import { getStudentProfileBySessionToken } from '../../../../../../src/server/web/auth/service';
import { getStudentAccessTokenFromRequest } from '../../../../../../src/server/web/auth/getAccessTokenFromRequest';
import { sendStudentTestPushNotification } from '../../../../../../src/server/web/notifications/service';

export const runtime = 'nodejs';

export async function POST(request) {
  try {
    const sessionToken = getStudentAccessTokenFromRequest(request);
    const auth = await getStudentProfileBySessionToken(sessionToken);

    if (!auth.ok || !auth.student?.id) {
      return NextResponse.json({ error: auth.error || 'Unauthorized access. Please login again.' }, { status: auth.status || 401 });
    }

    const payload = await request.json().catch(() => ({}));
    const result = await sendStudentTestPushNotification({
      studentId: auth.student.id,
      title: payload?.title,
      body: payload?.body,
      route: payload?.route
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status || 400 });
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Unable to send test notification right now. Please try again.' }, { status: 500 });
  }
}
