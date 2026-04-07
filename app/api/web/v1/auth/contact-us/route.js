import { NextResponse } from 'next/server';
import { getStudentProfileBySessionToken } from '../../../../../../src/server/web/auth/service';
import { getStudentAccessTokenFromRequest } from '../../../../../../src/server/web/auth/getAccessTokenFromRequest';
import { submitAuthenticatedStudentContactUsRequestWithDetails } from '../../../../../../src/server/web/contact/service';
import { uploadContactAttachmentToCloudinary } from '../../../../../../src/server/cloudinary/uploadContactAttachment';

const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
const SUBJECT_MIN_LENGTH = 3;
const SUBJECT_MAX_LENGTH = 120;
const MESSAGE_MIN_LENGTH = 10;
const MESSAGE_MAX_LENGTH = 2000;
const MAX_IMAGE_SIZE_BYTES = 2 * 1024 * 1024;
const MAX_ATTACHMENTS = 5;
const VALID_IMAGE_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const PRIORITY_TECHNICAL = 'TECHNICAL_AND_ACCOUNT_HELP';
const SUPPORT_EMAIL = process.env.CONTACT_SUPPORT_EMAIL || 'support@gullakguru.com';

export const runtime = 'nodejs';

const getJsonPayload = async (request) => {
  const payload = await request.json();
  return {
    email: String(payload?.email || '').trim(),
    subject: String(payload?.subject || '').trim(),
    message: String(payload?.message || '').trim(),
    priority: String(payload?.priority || PRIORITY_TECHNICAL).trim(),
    attachmentFiles: []
  };
};

const getMultipartPayload = async (request) => {
  const formData = await request.formData();

  const attachmentFiles = [];
  const attachments = formData.getAll('attachments');
  const images = formData.getAll('images');
  const image = formData.get('image');
  const profileImage = formData.get('profileImage');

  for (const item of [...attachments, ...images, image, profileImage]) {
    if (!item || typeof item === 'string') continue;
    attachmentFiles.push(item);
  }

  return {
    email: String(formData.get('email') || '').trim(),
    subject: String(formData.get('subject') || '').trim(),
    message: String(formData.get('message') || '').trim(),
    priority: String(formData.get('priority') || PRIORITY_TECHNICAL).trim(),
    attachmentFiles
  };
};

export async function POST(request) {
  try {
    const contentType = String(request.headers.get('content-type') || '').toLowerCase();
    const payload = contentType.includes('multipart/form-data')
      ? await getMultipartPayload(request)
      : await getJsonPayload(request);
    const email = payload.email;
    const subject = payload.subject;
    const message = payload.message;
    const priority = String(payload.priority || PRIORITY_TECHNICAL).trim().toUpperCase();
    const attachmentFiles = payload.attachmentFiles;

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

    if (priority !== PRIORITY_TECHNICAL) {
      return NextResponse.json({ error: 'Priority must be Technical and account help.' }, { status: 400 });
    }

    const sessionToken = getStudentAccessTokenFromRequest(request);
    const auth = await getStudentProfileBySessionToken(sessionToken);
    if (!auth.ok) {
      return NextResponse.json({ error: auth.error }, { status: auth.status || 401 });
    }

    const registeredEmail = String(auth.student?.email || '').trim().toLowerCase();
    if (email.toLowerCase() !== registeredEmail) {
      return NextResponse.json({ error: 'Please use your registered email address.' }, { status: 400 });
    }

    if (attachmentFiles.length > MAX_ATTACHMENTS) {
      return NextResponse.json({ error: `You can upload up to ${MAX_ATTACHMENTS} images.` }, { status: 400 });
    }

    const attachmentUrls = [];
    for (const file of attachmentFiles) {
      if (!VALID_IMAGE_MIME_TYPES.has(file.type)) {
        return NextResponse.json({ error: 'Only JPG, PNG, or WEBP images are allowed.' }, { status: 400 });
      }
      if (file.size > MAX_IMAGE_SIZE_BYTES) {
        return NextResponse.json({ error: 'Each image must be 2MB or less.' }, { status: 400 });
      }

      const bytes = await file.arrayBuffer();
      const upload = await uploadContactAttachmentToCloudinary({
        fileBuffer: Buffer.from(bytes),
        mimeType: file.type
      });
      attachmentUrls.push(upload.secureUrl);
    }

    const result = await submitAuthenticatedStudentContactUsRequestWithDetails({
      student: auth.student,
      email,
      priority,
      subject,
      message,
      attachmentUrls
    });

    return NextResponse.json({
      ...result,
      support: {
        email: SUPPORT_EMAIL,
        priority: 'Technical and account help',
        sla: 'Response in 24-48 hrs'
      }
    });
  } catch (error) {
    console.error(error);
    const message = String(error?.message || '');
    if (message.includes('Cloudinary configuration is incomplete')) {
      return NextResponse.json({ error: 'Attachment upload is not configured on server. Please contact support.' }, { status: 500 });
    }
    return NextResponse.json({ error: 'Unable to submit your request right now. Please try again.' }, { status: 500 });
  }
}
