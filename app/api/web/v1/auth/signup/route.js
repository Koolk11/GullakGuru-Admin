import { NextResponse } from 'next/server';
import { signupStudent } from '../../../../../../src/server/web/auth/service';
import { uploadProfileImageToCloudinary } from '../../../../../../src/server/cloudinary/uploadProfileImage';

const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
const phoneRegex = /^\+?[0-9]{10,15}$/;
const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#])/;
const allowedGenders = new Set(['male', 'female', 'other', 'prefer_not_to_say']);
const MAX_IMAGE_SIZE_BYTES = 2 * 1024 * 1024;
const VALID_IMAGE_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

export const runtime = 'nodejs';

const getTextField = (source, key) => String(source?.[key] || '').trim();
const getFormField = (formData, key) => String(formData.get(key) || '').trim();

const parseSignupPayload = async (request) => {
  const contentType = String(request.headers.get('content-type') || '').toLowerCase();

  if (!contentType.includes('multipart/form-data')) {
    const payload = await request.json();
    return {
      firstName: getTextField(payload, 'firstName'),
      lastName: getTextField(payload, 'lastName'),
      grade: getTextField(payload, 'grade'),
      profileImageUrl: getTextField(payload, 'profileImageUrl'),
      email: getTextField(payload, 'email'),
      phone: getTextField(payload, 'phone'),
      address: getTextField(payload, 'address'),
      gender: getTextField(payload, 'gender'),
      city: getTextField(payload, 'city'),
      state: getTextField(payload, 'state'),
      password: String(payload?.password || ''),
      passwordConfirmation: String(payload?.password_confirmation || payload?.confirmPassword || '')
    };
  }

  const formData = await request.formData();

  let profileImageUrl = getFormField(formData, 'profileImageUrl');
  const possibleFile =
    formData.get('profileImage') ||
    formData.get('image') ||
    formData.get('profileImageUrl') ||
    null;

  if (possibleFile && typeof possibleFile !== 'string') {
    if (!VALID_IMAGE_MIME_TYPES.has(possibleFile.type)) {
      throw new Error('Only JPG, PNG, or WEBP images are allowed.');
    }
    if (possibleFile.size > MAX_IMAGE_SIZE_BYTES) {
      throw new Error('Image size must be 2MB or less.');
    }

    const bytes = await possibleFile.arrayBuffer();
    const { secureUrl } = await uploadProfileImageToCloudinary({
      fileBuffer: Buffer.from(bytes),
      mimeType: possibleFile.type
    });
    profileImageUrl = secureUrl;
  }

  return {
    firstName: getFormField(formData, 'firstName'),
    lastName: getFormField(formData, 'lastName'),
    grade: getFormField(formData, 'grade'),
    profileImageUrl,
    email: getFormField(formData, 'email'),
    phone: getFormField(formData, 'phone'),
    address: getFormField(formData, 'address'),
    gender: getFormField(formData, 'gender'),
    city: getFormField(formData, 'city'),
    state: getFormField(formData, 'state'),
    password: getFormField(formData, 'password'),
    passwordConfirmation: getFormField(formData, 'password_confirmation') || getFormField(formData, 'confirmPassword')
  };
};

export async function POST(request) {
  try {
    const payload = await parseSignupPayload(request);
    const firstName = payload.firstName;
    const lastName = payload.lastName;
    const grade = payload.grade;
    const profileImageUrl = payload.profileImageUrl;
    const email = payload.email;
    const phone = payload.phone;
    const address = payload.address;
    const gender = payload.gender;
    const city = payload.city;
    const state = payload.state;
    const password = payload.password;
    const passwordConfirmation = payload.passwordConfirmation;

    if (
      !firstName ||
      !lastName ||
      !grade ||
      !profileImageUrl ||
      !email ||
      !phone ||
      !address ||
      !gender ||
      !city ||
      !state ||
      !password ||
      !passwordConfirmation
    ) {
      return NextResponse.json({ error: 'Please fill all required signup fields.' }, { status: 400 });
    }

    if (!/^https?:\/\//i.test(profileImageUrl)) {
      return NextResponse.json({ error: 'Please provide a valid profile image URL.' }, { status: 400 });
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

    if (!allowedGenders.has(gender.toLowerCase())) {
      return NextResponse.json(
        { error: 'Gender must be one of: male, female, other, prefer_not_to_say.' },
        { status: 400 }
      );
    }

    if (password.length < 8 || password.length > 14 || !passwordRegex.test(password)) {
      return NextResponse.json(
        { error: 'Password must be 8-14 chars with upper, lower, number, and special character.' },
        { status: 400 }
      );
    }

    if (password !== passwordConfirmation) {
      return NextResponse.json({ error: 'Password and confirm password do not match.' }, { status: 400 });
    }

    const result = await signupStudent(payload);

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status || 400 });
    }

    return NextResponse.json({
      ...result,
      requestAccepted: true,
      accountStatus: result.student?.accountStatus || 'PENDING_REVIEW'
    });
  } catch (error) {
    console.error(error);

    const message = String(error?.message || '');
    const isKnownValidationError =
      message === 'Only JPG, PNG, or WEBP images are allowed.' ||
      message === 'Image size must be 2MB or less.' ||
      message.includes('Failed to parse body as FormData') ||
      message.includes('Unexpected end of form');
    if (isKnownValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    if (message.includes('Cloudinary configuration is incomplete')) {
      return NextResponse.json({ error: 'Image upload is not configured on server. Please contact support.' }, { status: 500 });
    }

    if (process.env.NODE_ENV !== 'production') {
      return NextResponse.json(
        { error: 'Unable to sign up right now. Please try again.', debugMessage: message || 'Unknown error' },
        { status: 500 }
      );
    }

    return NextResponse.json({ error: 'Unable to sign up right now. Please try again.' }, { status: 500 });
  }
}
