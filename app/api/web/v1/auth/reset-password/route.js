import { NextResponse } from 'next/server';
import { resetStudentPasswordWithOtp } from '../../../../../../src/server/web/auth/service';

const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
const otpRegex = /^\d{6}$/;
const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#])/;

export async function POST(request) {
  try {
    const payload = await request.json();
    const email = String(payload?.email || '').trim();
    const otp = String(payload?.otp || '').trim();
    const newPassword = String(payload?.newPassword || '');

    if (!email || !otp || !newPassword) {
      return NextResponse.json({ error: 'Please provide email, OTP, and new password.' }, { status: 400 });
    }

    if (!emailRegex.test(email)) {
      return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
    }

    if (!otpRegex.test(otp)) {
      return NextResponse.json({ error: 'Please enter a valid 6-digit OTP.' }, { status: 400 });
    }

    if (newPassword.length < 8 || newPassword.length > 14 || !passwordRegex.test(newPassword)) {
      return NextResponse.json(
        { error: 'Password must be 8-14 chars with upper, lower, number, and special character.' },
        { status: 400 }
      );
    }

    const result = await resetStudentPasswordWithOtp({
      email,
      otp,
      newPassword
    });
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Unable to reset password right now. Please try again.' }, { status: 500 });
  }
}
