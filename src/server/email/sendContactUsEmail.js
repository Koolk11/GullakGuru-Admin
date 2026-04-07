import nodemailer from 'nodemailer';

const smtpHost = process.env.SMTP_HOST;
const smtpPort = Number(process.env.SMTP_PORT || 465);
const smtpUser = process.env.SMTP_USER;
const smtpPass = process.env.SMTP_PASS;
const smtpFrom = process.env.SMTP_FROM || smtpUser;
const contactUsTo = process.env.CONTACT_US_TO_EMAIL || smtpUser;

const hasSmtpConfig = () => Boolean(smtpHost && smtpPort && smtpUser && smtpPass && smtpFrom && contactUsTo);

const createTransporter = () =>
  nodemailer.createTransport({
    host: smtpHost,
    port: smtpPort,
    secure: smtpPort === 465,
    auth: {
      user: smtpUser,
      pass: smtpPass
    }
  });

const escapeHtml = (value) =>
  String(value || '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');

export const sendContactUsEmail = async ({ fromEmail, subject, message }) => {
  if (!hasSmtpConfig()) {
    throw new Error('SMTP configuration is incomplete');
  }

  const safeFromEmail = String(fromEmail || '').trim();
  const safeSubject = String(subject || '').trim();
  const safeMessage = String(message || '').trim();
  const transporter = createTransporter();

  await transporter.sendMail({
    from: smtpFrom,
    to: contactUsTo,
    replyTo: safeFromEmail,
    subject: `[Contact Us] ${safeSubject}`,
    text: `New contact request\n\nFrom: ${safeFromEmail}\nSubject: ${safeSubject}\n\nMessage:\n${safeMessage}`,
    html: `
      <div style="font-family:Arial,sans-serif;line-height:1.5;color:#111827">
        <p><strong>New Contact Us request</strong></p>
        <p><strong>From:</strong> ${escapeHtml(safeFromEmail)}</p>
        <p><strong>Subject:</strong> ${escapeHtml(safeSubject)}</p>
        <p><strong>Message:</strong></p>
        <div style="white-space:pre-wrap">${escapeHtml(safeMessage)}</div>
      </div>
    `
  });
};
