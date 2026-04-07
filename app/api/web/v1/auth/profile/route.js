import { NextResponse } from 'next/server';
import { getStudentProfileBySessionToken } from '../../../../../../src/server/web/auth/service';
import { getStudentAccessTokenFromRequest } from '../../../../../../src/server/web/auth/getAccessTokenFromRequest';

export const runtime = 'nodejs';

export async function GET(request) {
  try {
    const sessionToken = getStudentAccessTokenFromRequest(request);
    const result = await getStudentProfileBySessionToken(sessionToken);

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status || 401 });
    }

    return NextResponse.json({
      ok: true,
      student: result.student,
      message: 'Profile loaded successfully.'
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Unable to load profile right now. Please try again.' }, { status: 500 });
  }
}
