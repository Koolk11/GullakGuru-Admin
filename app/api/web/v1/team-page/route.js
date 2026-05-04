import { NextResponse } from 'next/server';
import { getPublishedTeamPageForWeb } from '../../../../../src/server/admin/team/service';
import { getOrSetTtlCache } from '../../../../../src/server/shared/requestCache';

const CACHE_TTL_MS = 60 * 1000;

export async function GET() {
  const routeStart = Date.now();
  try {
    const dataStart = Date.now();
    const { value: result, hit } = await getOrSetTtlCache({
      namespace: 'web-team-page',
      key: 'published',
      ttlMs: CACHE_TTL_MS,
      producer: () => getPublishedTeamPageForWeb()
    });
    const dataDurationMs = Date.now() - dataStart;

    const response = NextResponse.json(result);
    response.headers.set(
      'Server-Timing',
      `data;dur=${dataDurationMs},total;dur=${Date.now() - routeStart}`
    );
    response.headers.set('X-Web-Cache', hit ? 'HIT' : 'MISS');
    return response;
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Unable to load team page right now. Please try again.' }, { status: 500 });
  }
}
