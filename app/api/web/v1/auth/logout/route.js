import { NextResponse } from 'next/server';
import { logoutStudentBySessionToken } from '../../../../../../src/server/web/auth/service';
import { getStudentAccessTokenFromRequest } from '../../../../../../src/server/web/auth/getAccessTokenFromRequest';

export async function POST(request) {
  try {
    const sessionToken = getStudentAccessTokenFromRequest(request);
    await logoutStudentBySessionToken(sessionToken);

    return NextResponse.json({
      ok: true,
      message: 'Logged out successfully.'
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Unable to logout right now. Please try again.' }, { status: 500 });
  }
}
