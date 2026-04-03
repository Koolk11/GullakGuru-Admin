import { NextResponse } from 'next/server';
import { logoutBySessionToken } from '../../../../../src/server/admin/auth/service';
import { getAccessTokenFromRequest } from '../../../../../src/server/admin/auth/getAccessTokenFromRequest';

export async function POST(request) {
  try {
    const sessionToken = getAccessTokenFromRequest(request);

    await logoutBySessionToken(sessionToken);
    return NextResponse.json({
      ok: true,
      message: 'Logged out successfully.'
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Unable to logout right now. Please try again.' }, { status: 500 });
  }
}
