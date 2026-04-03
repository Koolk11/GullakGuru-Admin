import { NextResponse } from 'next/server';
import { loginStudent } from '../../../../../../src/server/web/auth/service';

const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

export async function POST(request) {
  try {
    const payload = await request.json();
    const email = String(payload?.email || '').trim();
    const password = String(payload?.password || '');

    if (!email || !password) {
      return NextResponse.json({ error: 'Please enter email and password.' }, { status: 400 });
    }

    if (!emailRegex.test(email)) {
      return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
    }

    const result = await loginStudent(payload);

    if (!result.ok) {
      return NextResponse.json(
        {
          error: result.error,
          accountStatus: result.accountStatus || null
        },
        { status: result.status || 400 }
      );
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Unable to login right now. Please try again.' }, { status: 500 });
  }
}
