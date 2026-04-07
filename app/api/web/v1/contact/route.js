import { NextResponse } from 'next/server';
import { submitContactUsRequest } from '../../../../../src/server/web/contact/service';

const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
const SUBJECT_MIN_LENGTH = 3;
const SUBJECT_MAX_LENGTH = 120;
const MESSAGE_MIN_LENGTH = 10;
const MESSAGE_MAX_LENGTH = 2000;

export const runtime = 'nodejs';

export async function POST(request) {
  try {
    const payload = await request.json();
    const email = String(payload?.email || '').trim();
    const subject = String(payload?.subject || '').trim();
    const message = String(payload?.message || '').trim();

    if (!email || !subject || !message) {
      return NextResponse.json({ error: 'Please provide email, subject, and message.' }, { status: 400 });
    }

    if (!emailRegex.test(email)) {
      return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
    }

    if (subject.length < SUBJECT_MIN_LENGTH || subject.length > SUBJECT_MAX_LENGTH) {
      return NextResponse.json(
        { error: `Subject must be between ${SUBJECT_MIN_LENGTH} and ${SUBJECT_MAX_LENGTH} characters.` },
        { status: 400 }
      );
    }

    if (message.length < MESSAGE_MIN_LENGTH || message.length > MESSAGE_MAX_LENGTH) {
      return NextResponse.json(
        { error: `Message must be between ${MESSAGE_MIN_LENGTH} and ${MESSAGE_MAX_LENGTH} characters.` },
        { status: 400 }
      );
    }

    const result = await submitContactUsRequest({ email, subject, message });
    return NextResponse.json(result);
  } catch (error) {
    console.error(error);

    const message = String(error?.message || '');
    if (message.includes('SMTP configuration is incomplete')) {
      return NextResponse.json(
        { error: 'Contact service is not configured right now. Please try again later.' },
        { status: 500 }
      );
    }

    return NextResponse.json({ error: 'Unable to send your request right now. Please try again.' }, { status: 500 });
  }
}
