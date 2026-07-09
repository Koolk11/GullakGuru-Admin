import { NextResponse } from 'next/server';
import { getStudentProfileBySessionToken } from '../../../../../src/server/web/auth/service';
import { getStudentAccessTokenFromRequest } from '../../../../../src/server/web/auth/getAccessTokenFromRequest';
import { listQuizzesForStudentWeb } from '../../../../../src/server/web/quizzes/service';
import { getOrSetTtlCache } from '../../../../../src/server/shared/requestCache';

export const runtime = 'nodejs';
const CACHE_TTL_MS = 20 * 1000;

export async function GET(request) {
  const routeStart = Date.now();
  try {
    const authStart = Date.now();
    const sessionToken = getStudentAccessTokenFromRequest(request);
    const auth = await getStudentProfileBySessionToken(sessionToken);
    const authDurationMs = Date.now() - authStart;

    if (!auth.ok || !auth.student?.id) {
      return NextResponse.json({ error: auth.error || 'Unauthorized access. Please login again.' }, { status: auth.status || 401 });
    }

    const { searchParams } = new URL(request.url);
    const q = searchParams.get('q') || '';
    const topic = searchParams.get('topic') || '';
    const category = searchParams.get('category') || '';
    const learner = searchParams.get('learner') || '';
    const difficulty = searchParams.get('difficulty') || '';
    const level = searchParams.get('level') || '';
    const page = Number(searchParams.get('page') || '1');
    const pageSize = Number(searchParams.get('pageSize') || '10');

    const dataStart = Date.now();
    const cacheKey = `student:${auth.student.id}:q:${q}:topic:${topic}:category:${category}:learner:${learner}:difficulty:${difficulty}:level:${level}:page:${page}:pageSize:${pageSize}`;
    const { value: result, hit } = await getOrSetTtlCache({
      namespace: 'web-quizzes-list',
      key: cacheKey,
      ttlMs: CACHE_TTL_MS,
      producer: () =>
        listQuizzesForStudentWeb({
          studentId: auth.student.id,
          query: q,
          topic,
          category,
          learner,
          difficulty,
          level,
          page,
          pageSize
        })
    });
    const dataDurationMs = Date.now() - dataStart;

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status || 400 });
    }

    const response = NextResponse.json(result);
    response.headers.set(
      'Server-Timing',
      `auth;dur=${authDurationMs},data;dur=${dataDurationMs},total;dur=${Date.now() - routeStart}`
    );
    response.headers.set('X-Web-Cache', hit ? 'HIT' : 'MISS');
    return response;
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Unable to load quizzes right now. Please try again.' }, { status: 500 });
  }
}
