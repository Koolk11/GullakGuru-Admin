import { NextResponse } from 'next/server';
import { getPublishedTeamPageForWeb } from '../../../../../src/server/admin/team/service';

export async function GET() {
  try {
    const result = await getPublishedTeamPageForWeb();
    return NextResponse.json(result);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Unable to load team page right now. Please try again.' }, { status: 500 });
  }
}
