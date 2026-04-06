import { NextResponse } from 'next/server';
import { logoutStudentBySessionToken } from '../../../../../../src/server/web/auth/service';

const getAccessTokenFromRequest = (request) => {
  const authHeader = request.headers.get('authorization') || request.headers.get('Authorization') || '';
  if (authHeader.toLowerCase().startsWith('bearer ')) {
    return authHeader.slice(7).trim();
  }

  const cookieHeader = request.headers.get('cookie') || '';
  const tokenCookie = cookieHeader
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith('student_auth_session='));

  if (!tokenCookie) return '';
  return decodeURIComponent(tokenCookie.split('=').slice(1).join('=') || '');
};

export async function POST(request) {
  try {
    const sessionToken = getAccessTokenFromRequest(request);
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
