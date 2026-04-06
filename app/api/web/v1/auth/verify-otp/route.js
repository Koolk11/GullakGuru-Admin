import { NextResponse } from 'next/server';
import { verifyStudentPasswordResetOtp } from '../../../../../../src/server/web/auth/service';

const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
const otpRegex = /^\d{6}$/;

export async function POST(request) {
  try {
    const payload = await request.json();
    const email = String(payload?.email || '').trim();
    const otp = String(payload?.otp || '').trim();

    if (!email || !otp) {
      return NextResponse.json({ error: 'Please enter email and 6-digit OTP.' }, { status: 400 });
    }

    if (!emailRegex.test(email)) {
      return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
    }

    if (!otpRegex.test(otp)) {
      return NextResponse.json({ error: 'Please enter a valid 6-digit OTP.' }, { status: 400 });
    }

    const result = await verifyStudentPasswordResetOtp({ email, otp });
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Unable to verify OTP right now. Please try again.' }, { status: 500 });
  }
}
