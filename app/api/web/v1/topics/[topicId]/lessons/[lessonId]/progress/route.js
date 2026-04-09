import { NextResponse } from 'next/server';
import { getStudentProfileBySessionToken } from '../../../../../../../../../src/server/web/auth/service';
import { getStudentAccessTokenFromRequest } from '../../../../../../../../../src/server/web/auth/getAccessTokenFromRequest';
import { setLessonProgressForStudentWeb } from '../../../../../../../../../src/server/web/topics/service';

export const runtime = 'nodejs';

export async function PATCH(request, context) {
  try {
    const sessionToken = getStudentAccessTokenFromRequest(request);
    const auth = await getStudentProfileBySessionToken(sessionToken);

    if (!auth.ok || !auth.student?.id) {
      return NextResponse.json({ error: auth.error || 'Unauthorized access. Please login again.' }, { status: auth.status || 401 });
    }

    const payload = await request.json();
    const resolvedParams = await context.params;
    const topicId = String(resolvedParams?.topicId || '').trim();
    const lessonId = String(resolvedParams?.lessonId || '').trim();

    const result = await setLessonProgressForStudentWeb({
      studentId: auth.student.id,
      topicId,
      lessonId,
      status: payload?.status
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status || 400 });
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Unable to update lesson progress right now. Please try again.' }, { status: 500 });
  }
}
