import { NextResponse } from 'next/server';
import { getStudentProfileBySessionToken } from '../../../../../src/server/web/auth/service';
import { getStudentAccessTokenFromRequest } from '../../../../../src/server/web/auth/getAccessTokenFromRequest';
import { getStudentNotifications } from '../../../../../src/server/web/notifications/service';

export const runtime = 'nodejs';

export async function GET(request) {
  try {
    const sessionToken = getStudentAccessTokenFromRequest(request);
    const auth = await getStudentProfileBySessionToken(sessionToken);

    if (!auth.ok || !auth.student?.id) {
      return NextResponse.json({ error: auth.error || 'Unauthorized access. Please login again.' }, { status: auth.status || 401 });
    }

    const { searchParams } = new URL(request.url);
    const page = searchParams.get('page');
    const pageSize = searchParams.get('pageSize');
    const unreadOnlyRaw = String(searchParams.get('unreadOnly') || '').trim().toLowerCase();
    const unreadOnly = unreadOnlyRaw === '1' || unreadOnlyRaw === 'true' || unreadOnlyRaw === 'yes';

    const result = await getStudentNotifications({
      studentId: auth.student.id,
      page,
      pageSize,
      unreadOnly
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status || 400 });
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Unable to load notifications right now. Please try again.' }, { status: 500 });
  }
}
