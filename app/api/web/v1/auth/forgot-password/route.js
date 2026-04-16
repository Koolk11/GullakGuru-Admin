import { NextResponse } from 'next/server';
import { createStudentPasswordResetOtp } from '../../../../../../src/server/web/auth/service';

const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

export async function POST(request) {
  try {
    const payload = await request.json();
    const email = String(payload?.email || '').trim();

    if (!email) {
      return NextResponse.json({ error: 'Please enter your email address.' }, { status: 400 });
    }

    if (!emailRegex.test(email)) {
      return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
    }

    const result = await createStudentPasswordResetOtp({ email });
    if (!result.ok) {
      return NextResponse.json(
        {
          ok: false,
          response: false,
          error: result.error
        },
        { status: result.status || 400 }
      );
    }

    return NextResponse.json({
      ...result,
      response: true
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      {
        ok: false,
        response: false,
        error: 'Unable to send OTP right now. Please try again.'
      },
      { status: 500 }
    );
  }
}
