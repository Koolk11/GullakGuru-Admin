import nodemailer from 'nodemailer';

const smtpHost = process.env.SMTP_HOST;
const smtpPort = Number(process.env.SMTP_PORT || 465);
const smtpUser = process.env.SMTP_USER;
const smtpPass = process.env.SMTP_PASS;
const smtpFrom = process.env.SMTP_FROM || smtpUser;

const hasSmtpConfig = () => Boolean(smtpHost && smtpPort && smtpUser && smtpPass && smtpFrom);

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

export const sendOtpEmail = async ({ toEmail, otp, expiryMinutes, appName = 'Gullak Guru Admin', subject }) => {
  if (!hasSmtpConfig()) {
    throw new Error('SMTP configuration is incomplete');
  }

  const transporter = createTransporter();
  await transporter.sendMail({
    from: smtpFrom,
    to: toEmail,
    subject: subject || `Your ${appName} OTP`,
    text: `Your OTP for ${appName} is ${otp}. It is valid for ${expiryMinutes} minutes.`,
    html: `
      <div style="font-family:Arial,sans-serif;line-height:1.5;color:#111827">
        <p>Hello,</p>
        <p>Your OTP for ${appName} is:</p>
        <p style="font-size:22px;font-weight:700;letter-spacing:4px">${otp}</p>
        <p>This OTP is valid for ${expiryMinutes} minutes.</p>
        <p>If you did not request this, you can ignore this email.</p>
      </div>
    `
  });
};
