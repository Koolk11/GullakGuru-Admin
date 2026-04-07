import { NextResponse } from 'next/server';
import { uploadProfileImageToCloudinary } from '../../../../../../src/server/cloudinary/uploadProfileImage';
import { updateStudentProfileBySessionToken } from '../../../../../../src/server/web/auth/service';
import { getStudentAccessTokenFromRequest } from '../../../../../../src/server/web/auth/getAccessTokenFromRequest';

const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
const phoneRegex = /^\+?[0-9]{10,15}$/;
const allowedGenders = new Set(['male', 'female', 'other', 'prefer_not_to_say']);
const MAX_IMAGE_SIZE_BYTES = 2 * 1024 * 1024;
const VALID_IMAGE_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

export const runtime = 'nodejs';

const getFormField = (formData, key) => String(formData.get(key) || '').trim();

export async function POST(request) {
  try {
    const formData = await request.formData();

    const firstName = getFormField(formData, 'firstName');
    const lastName = getFormField(formData, 'lastName');
    const email = getFormField(formData, 'email');
    const phone = getFormField(formData, 'phone');
    const grade = getFormField(formData, 'grade');
    const address = getFormField(formData, 'address');
    const gender = getFormField(formData, 'gender').toLowerCase();
    const city = getFormField(formData, 'city');
    const state = getFormField(formData, 'state');

    if (!firstName || !lastName || !email || !phone || !grade || !address || !gender || !city || !state) {
      return NextResponse.json({ error: 'Please fill all required profile fields.' }, { status: 400 });
    }

    if (firstName.length < 2 || firstName.length > 50 || lastName.length < 2 || lastName.length > 50) {
      return NextResponse.json({ error: 'First name and last name should be between 2 and 50 characters.' }, { status: 400 });
    }

    if (!emailRegex.test(email)) {
      return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
    }

    if (!phoneRegex.test(phone)) {
      return NextResponse.json({ error: 'Please enter a valid phone number.' }, { status: 400 });
    }

    if (address.length < 5 || address.length > 250) {
      return NextResponse.json({ error: 'Address should be between 5 and 250 characters.' }, { status: 400 });
    }

    if (!allowedGenders.has(gender)) {
      return NextResponse.json(
        { error: 'Gender must be one of: male, female, other, prefer_not_to_say.' },
        { status: 400 }
      );
    }

    let profileImageUrl = '';
    const profileImageFile = formData.get('profileImage') || formData.get('image');
    if (profileImageFile && typeof profileImageFile !== 'string') {
      if (!VALID_IMAGE_MIME_TYPES.has(profileImageFile.type)) {
        return NextResponse.json({ error: 'Only JPG, PNG, or WEBP images are allowed.' }, { status: 400 });
      }

      if (profileImageFile.size > MAX_IMAGE_SIZE_BYTES) {
        return NextResponse.json({ error: 'Image size must be 2MB or less.' }, { status: 400 });
      }

      const bytes = await profileImageFile.arrayBuffer();
      const upload = await uploadProfileImageToCloudinary({
        fileBuffer: Buffer.from(bytes),
        mimeType: profileImageFile.type
      });
      profileImageUrl = upload.secureUrl;
    }

    const sessionToken = getStudentAccessTokenFromRequest(request);
    const result = await updateStudentProfileBySessionToken(sessionToken, {
      firstName,
      lastName,
      email,
      phone,
      grade,
      address,
      gender,
      city,
      state,
      ...(profileImageUrl ? { profileImageUrl } : {})
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status || 400 });
    }

    return NextResponse.json({
      ok: true,
      student: result.student,
      ...(profileImageUrl ? { imageUrl: profileImageUrl } : {}),
      message: result.message
    });
  } catch (error) {
    console.error(error);

    const message = String(error?.message || '');
    if (message.includes('Cloudinary configuration is incomplete')) {
      return NextResponse.json({ error: 'Image upload is not configured on server. Please contact support.' }, { status: 500 });
    }

    return NextResponse.json({ error: 'Unable to update profile right now. Please try again.' }, { status: 500 });
  }
}
