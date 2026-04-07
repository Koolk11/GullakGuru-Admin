import { NextResponse } from 'next/server';
import { changeStudentPasswordBySessionToken } from '../../../../../../src/server/web/auth/service';
import { getStudentAccessTokenFromRequest } from '../../../../../../src/server/web/auth/getAccessTokenFromRequest';

const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#])/;

export async function POST(request) {
  try {
    const payload = await request.json();
    const currentPassword = String(payload?.currentPassword || '');
    const password = String(payload?.password || '');
    const passwordConfirmation = String(payload?.password_confirmation || payload?.confirmPassword || '');

    if (!currentPassword || !password || !passwordConfirmation) {
      return NextResponse.json({ error: 'Please fill current, new, and confirm password.' }, { status: 400 });
    }

    if (password.length < 8 || password.length > 14 || !passwordRegex.test(password)) {
      return NextResponse.json(
        { error: 'Password must be 8-14 chars with upper, lower, number, and special character.' },
        { status: 400 }
      );
    }

    if (password !== passwordConfirmation) {
      return NextResponse.json({ error: 'Passwords do not match.' }, { status: 400 });
    }

    const sessionToken = getStudentAccessTokenFromRequest(request);
    const result = await changeStudentPasswordBySessionToken(sessionToken, {
      currentPassword,
      password
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status || 400 });
    }

    return NextResponse.json({
      ok: true,
      message: result.message
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Unable to change password right now. Please try again.' }, { status: 500 });
  }
}
