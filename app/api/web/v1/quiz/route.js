import { NextResponse } from 'next/server';
import { getStudentProfileBySessionToken } from '../../../../../src/server/web/auth/service';
import { getStudentAccessTokenFromRequest } from '../../../../../src/server/web/auth/getAccessTokenFromRequest';
import { listQuizzesForStudentWeb } from '../../../../../src/server/web/quizzes/service';

export const runtime = 'nodejs';

export async function GET(request) {
  try {
    const sessionToken = getStudentAccessTokenFromRequest(request);
    const auth = await getStudentProfileBySessionToken(sessionToken);

    if (!auth.ok || !auth.student?.id) {
      return NextResponse.json({ error: auth.error || 'Unauthorized access. Please login again.' }, { status: auth.status || 401 });
    }

    const { searchParams } = new URL(request.url);
    const q = searchParams.get('q') || '';
    const topic = searchParams.get('topic') || '';
    const page = Number(searchParams.get('page') || '1');
    const pageSize = Number(searchParams.get('pageSize') || '10');

    const result = await listQuizzesForStudentWeb({
      studentId: auth.student.id,
      query: q,
      topic,
      page,
      pageSize
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status || 400 });
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Unable to load quizzes right now. Please try again.' }, { status: 500 });
  }
}
