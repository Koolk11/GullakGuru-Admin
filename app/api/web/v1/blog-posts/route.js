import { NextResponse } from 'next/server';
import { getPublishedBlogPostsForWeb } from '../../../../../src/server/admin/blog/service';

export async function GET() {
  try {
    const result = await getPublishedBlogPostsForWeb();
    return NextResponse.json(result);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Unable to load blog posts right now. Please try again.' }, { status: 500 });
  }
}
