import { NextResponse } from 'next/server';
import { getStudentProfileBySessionToken } from '../../../../../../../src/server/web/auth/service';
import { getStudentAccessTokenFromRequest } from '../../../../../../../src/server/web/auth/getAccessTokenFromRequest';
import { listTopicLessonsForStudentWeb } from '../../../../../../../src/server/web/topics/service';
import { getOrSetTtlCache } from '../../../../../../../src/server/shared/requestCache';

export const runtime = 'nodejs';
const CACHE_TTL_MS = 20 * 1000;

export async function GET(request, context) {
  const routeStart = Date.now();
  try {
    const authStart = Date.now();
    const sessionToken = getStudentAccessTokenFromRequest(request);
    const auth = await getStudentProfileBySessionToken(sessionToken);
    const authDurationMs = Date.now() - authStart;

    if (!auth.ok || !auth.student?.id) {
      return NextResponse.json({ error: auth.error || 'Unauthorized access. Please login again.' }, { status: auth.status || 401 });
    }

    const resolvedParams = await context.params;
    const topicId = String(resolvedParams?.topicId || '').trim();

    const dataStart = Date.now();
    const cacheKey = `student:${auth.student.id}:topic:${topicId}:lessons`;
    const { value: result, hit } = await getOrSetTtlCache({
      namespace: 'web-topic-lessons',
      key: cacheKey,
      ttlMs: CACHE_TTL_MS,
      producer: () =>
        listTopicLessonsForStudentWeb({
          studentId: auth.student.id,
          topicId
        })
    });
    const dataDurationMs = Date.now() - dataStart;

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status || 400 });
    }

    const response = NextResponse.json(result);
    response.headers.set('Server-Timing', `auth;dur=${authDurationMs},data;dur=${dataDurationMs},total;dur=${Date.now() - routeStart}`);
    response.headers.set('X-Web-Cache', hit ? 'HIT' : 'MISS');
    return response;
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Unable to load topic lessons right now. Please try again.' }, { status: 500 });
  }
}
