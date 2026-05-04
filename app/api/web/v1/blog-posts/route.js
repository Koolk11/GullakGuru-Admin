import { NextResponse } from 'next/server';
import { getPublishedBlogPostsForWeb } from '../../../../../src/server/admin/blog/service';
import { getOrSetTtlCache } from '../../../../../src/server/shared/requestCache';

const CACHE_TTL_MS = 60 * 1000;

export async function GET() {
  const routeStart = Date.now();
  try {
    const dataStart = Date.now();
    const { value: result, hit } = await getOrSetTtlCache({
      namespace: 'web-blog-posts',
      key: 'published',
      ttlMs: CACHE_TTL_MS,
      producer: () => getPublishedBlogPostsForWeb()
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
    return NextResponse.json({ error: 'Unable to load blog posts right now. Please try again.' }, { status: 500 });
  }
}
