import { NextResponse } from 'next/server';
import {
  getAdminProfileBySessionToken,
  updateAdminProfileBySessionToken
} from '../../../../../src/server/admin/auth/service';
import { getAccessTokenFromRequest } from '../../../../../src/server/admin/auth/getAccessTokenFromRequest';

const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

export async function GET(request) {
  try {
    const sessionToken = getAccessTokenFromRequest(request);

    const result = await getAdminProfileBySessionToken(sessionToken);
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status || 401 });
    }

    return NextResponse.json({
      ok: true,
      user: result.user,
      message: 'Profile loaded successfully.'
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Unable to load profile right now. Please try again.' }, { status: 500 });
  }
}

export async function PATCH(request) {
  try {
    const payload = await request.json();
    const fullName = String(payload?.fullName || '').trim();
    const email = String(payload?.email || '').trim();

    if (!fullName || !email) {
      return NextResponse.json({ error: 'Please provide full name and email.' }, { status: 400 });
    }

    if (fullName.length < 2 || fullName.length > 60) {
      return NextResponse.json({ error: 'Name should be 2-60 characters long.' }, { status: 400 });
    }

    if (!emailRegex.test(email)) {
      return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
    }

    const sessionToken = getAccessTokenFromRequest(request);
    const result = await updateAdminProfileBySessionToken(sessionToken, {
      fullName,
      email
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status || 400 });
    }

    return NextResponse.json({
      ok: true,
      user: result.user,
      message: result.message
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Unable to update profile right now. Please try again.' }, { status: 500 });
  }
}
