import { NextResponse } from 'next/server';
import { loginWithEmailPassword } from '../../../../../src/server/admin/auth/service';

const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#])/;

export async function POST(request) {
  try {
    const payload = await request.json();
    const email = String(payload?.email || '').trim();
    const password = String(payload?.password || '');

    if (!email || !password) {
      return NextResponse.json(
        {
          error: 'Please enter email and password.'
        },
        { status: 400 }
      );
    }

    if (!emailRegex.test(email)) {
      return NextResponse.json(
        {
          error: 'Please enter a valid email address.'
        },
        { status: 400 }
      );
    }

    if (password.length < 8 || password.length > 14 || !passwordRegex.test(password)) {
      return NextResponse.json(
        {
          error:
            'Password must be 8-14 chars with upper, lower, number, and special character.'
        },
        { status: 400 }
      );
    }

    const result = await loginWithEmailPassword({ email, password });
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 401 });
    }

    const response = NextResponse.json({
      ok: true,
      message: `Welcome back, ${result.user.fullName || 'Admin'}. Signed in successfully.`,
      user: result.user,
      accessToken: result.session.token
    });

    return response;
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      {
        error: 'Sign-in failed due to a server issue. Please try again.'
      },
      { status: 500 }
    );
  }
}
