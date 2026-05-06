import { prisma } from '../../../lib/prisma';
import { sendOtpEmail } from '../../email/sendOtpEmail';
import {
  generateOtp,
  generateSessionToken,
  hashPassword,
  hashText,
  normalizeEmail,
  verifyPassword
} from '../../shared/security';

const OTP_TTL_MINUTES = 10;
const OTP_MAX_ATTEMPTS = 5;
const OTP_BLOCK_MINUTES = 10;
const SESSION_TTL_DAYS = 7;

const getLatestOtpRecord = (email) =>
  prisma.passwordResetOtp.findFirst({
    where: {
      email,
      usedAt: null,
      expiresAt: { gt: new Date() }
    },
    orderBy: { createdAt: 'desc' }
  });

const getActiveSession = (sessionToken) =>
  prisma.session.findFirst({
    where: {
      tokenHash: hashText(String(sessionToken || '')),
      revokedAt: null,
      expiresAt: { gt: new Date() }
    },
    select: {
      id: true,
      adminUserId: true,
      adminUser: {
        select: {
          id: true,
          email: true,
          fullName: true,
          profileImageUrl: true,
          isActive: true
        }
      }
    }
  });

const getActiveSessionWithPasswordHash = (sessionToken) =>
  prisma.session.findFirst({
    where: {
      tokenHash: hashText(String(sessionToken || '')),
      revokedAt: null,
      expiresAt: { gt: new Date() }
    },
    select: {
      id: true,
      adminUserId: true,
      adminUser: {
        select: {
          passwordHash: true,
          isActive: true
        }
      }
    }
  });

const revokeActiveAdminSessions = async (adminUserId, { exceptSessionId } = {}) => {
  const safeAdminUserId = String(adminUserId || '').trim();
  if (!safeAdminUserId) return;

  await prisma.session.updateMany({
    where: {
      adminUserId: safeAdminUserId,
      revokedAt: null,
      ...(exceptSessionId ? { id: { not: String(exceptSessionId) } } : {})
    },
    data: {
      revokedAt: new Date()
    }
  });
};

export const loginWithEmailPassword = async ({ email, password }) => {
  const normalizedEmail = normalizeEmail(email);
  const normalizedPassword = String(password || '');

  const user = await prisma.adminUser.findUnique({
    where: { email: normalizedEmail }
  });

  if (!user || !user.isActive) {
    return {
      ok: false,
      error: 'Invalid credentials. Please check email and password.'
    };
  }

  const isPasswordValid = await verifyPassword(normalizedPassword, user.passwordHash);
  if (!isPasswordValid) {
    return {
      ok: false,
      error: 'Invalid credentials. Please check email and password.'
    };
  }

  const sessionToken = generateSessionToken();
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000);
  await prisma.$transaction(async (tx) => {
    await tx.session.updateMany({
      where: {
        adminUserId: user.id,
        revokedAt: null
      },
      data: {
        revokedAt: new Date()
      }
    });

    await tx.session.create({
      data: {
        tokenHash: hashText(sessionToken),
        expiresAt,
        adminUserId: user.id
      }
    });
  });

  return {
    ok: true,
    user: {
      id: user.id,
      email: user.email,
      fullName: user.fullName || 'Admin User',
      profileImageUrl: user.profileImageUrl || ''
    },
    session: {
      token: sessionToken,
      expiresAt: expiresAt.toISOString()
    }
  };
};

export const createPasswordResetOtp = async ({ email }) => {
  const normalizedEmail = normalizeEmail(email);
  const user = await prisma.adminUser.findUnique({
    where: { email: normalizedEmail }
  });

  if (!user) {
    return { ok: false, status: 404, error: 'No admin account found for this email.' };
  }

  if (!user.isActive) {
    return { ok: false, status: 403, error: 'This admin account is inactive. Please contact support.' };
  }

  const otp = generateOtp();
  const expiresAt = new Date(Date.now() + OTP_TTL_MINUTES * 60 * 1000);

  const otpRecord = await prisma.passwordResetOtp.create({
    data: {
      email: normalizedEmail,
      otpHash: hashText(otp),
      expiresAt,
      adminUserId: user.id
    }
  });

  try {
    await sendOtpEmail({
      toEmail: normalizedEmail,
      otp,
      expiryMinutes: OTP_TTL_MINUTES
    });
  } catch (error) {
    console.error('Failed to send OTP email:', error);
    await prisma.passwordResetOtp.delete({
      where: { id: otpRecord.id }
    });
    return { ok: false, status: 500, error: 'Unable to send OTP email. Please try again.' };
  }

  return {
    ok: true,
    message: 'OTP sent successfully. Please check your email.',
    devOtp: process.env.NODE_ENV === 'production' ? undefined : otp
  };
};

export const verifyPasswordResetOtp = async ({ email, otp }) => {
  const normalizedEmail = normalizeEmail(email);
  const otpHash = hashText(String(otp || ''));
  const latestRecord = await getLatestOtpRecord(normalizedEmail);

  if (!latestRecord) {
    return { ok: false, error: 'Invalid or expired OTP. Please try again.' };
  }

  if (latestRecord.blockedUntil && latestRecord.blockedUntil > new Date()) {
    return { ok: false, error: 'Too many wrong attempts. Please wait and try again.' };
  }

  if (latestRecord.otpHash !== otpHash) {
    const nextAttemptCount = latestRecord.attemptCount + 1;
    const shouldBlock = nextAttemptCount >= OTP_MAX_ATTEMPTS;

    await prisma.passwordResetOtp.update({
      where: { id: latestRecord.id },
      data: {
        attemptCount: nextAttemptCount,
        blockedUntil: shouldBlock ? new Date(Date.now() + OTP_BLOCK_MINUTES * 60 * 1000) : null
      }
    });

    return { ok: false, error: 'Invalid or expired OTP. Please try again.' };
  }

  return { ok: true, message: 'OTP verified successfully.' };
};

export const resetPasswordWithOtp = async ({ email, otp, newPassword }) => {
  const normalizedEmail = normalizeEmail(email);
  const otpHash = hashText(String(otp || ''));
  const record = await getLatestOtpRecord(normalizedEmail);

  if (!record || record.otpHash !== otpHash) {
    return { ok: false, error: 'Invalid or expired OTP. Please try again.' };
  }

  if (record.blockedUntil && record.blockedUntil > new Date()) {
    return { ok: false, error: 'Too many wrong attempts. Please wait and try again.' };
  }

  const nextPasswordHash = await hashPassword(String(newPassword || ''));

  const updatedAdmin = await prisma.$transaction(async (tx) => {
    const nextAdmin = await tx.adminUser.update({
      where: { email: normalizedEmail },
      data: { passwordHash: nextPasswordHash }
    });
    await tx.passwordResetOtp.update({
      where: { id: record.id },
      data: { usedAt: new Date() }
    });
    await tx.session.updateMany({
      where: {
        adminUserId: nextAdmin.id,
        revokedAt: null
      },
      data: {
        revokedAt: new Date()
      }
    });

    return nextAdmin;
  });

  if (!updatedAdmin?.id) {
    return { ok: false, error: 'Unable to reset password right now. Please try again.' };
  }

  return { ok: true, message: 'Password reset successful. Please sign in again.' };
};

export const logoutBySessionToken = async (sessionToken) => {
  const token = String(sessionToken || '').trim();
  if (!token) {
    return { ok: true };
  }

  await prisma.session.updateMany({
    where: {
      tokenHash: hashText(token),
      revokedAt: null
    },
    data: {
      revokedAt: new Date()
    }
  });

  return { ok: true };
};

export const getAdminProfileBySessionToken = async (sessionToken) => {
  const session = await getActiveSession(sessionToken);
  if (!session || !session.adminUser?.isActive) {
    return { ok: false, status: 401, error: 'Unauthorized access. Please login again.' };
  }

  return {
    ok: true,
    user: {
      id: session.adminUser.id,
      fullName: session.adminUser.fullName || 'Admin User',
      email: session.adminUser.email,
      profileImageUrl: session.adminUser.profileImageUrl || ''
    }
  };
};

export const updateAdminProfileBySessionToken = async (sessionToken, payload) => {
  const session = await getActiveSession(sessionToken);
  if (!session || !session.adminUser?.isActive) {
    return { ok: false, status: 401, error: 'Unauthorized access. Please login again.' };
  }

  try {
    const updated = await prisma.adminUser.update({
      where: { id: session.adminUserId },
      data: {
        fullName: String(payload.fullName || '').trim(),
        email: normalizeEmail(payload.email)
      }
    });

    return {
      ok: true,
      user: {
        id: updated.id,
        fullName: updated.fullName || 'Admin User',
        email: updated.email,
        profileImageUrl: updated.profileImageUrl || ''
      },
      message: 'Profile updated successfully.'
    };
  } catch (error) {
    if (error?.code === 'P2002') {
      return { ok: false, status: 409, error: 'This email is already used by another account.' };
    }
    throw error;
  }
};

export const changeAdminPasswordBySessionToken = async (sessionToken, payload) => {
  const session = await getActiveSessionWithPasswordHash(sessionToken);
  if (!session || !session.adminUser?.isActive) {
    return { ok: false, status: 401, error: 'Unauthorized access. Please login again.' };
  }

  const currentPassword = String(payload.currentPassword || '');
  const nextPassword = String(payload.password || '');
  const currentValid = await verifyPassword(currentPassword, session.adminUser.passwordHash);

  if (!currentValid) {
    return { ok: false, status: 400, error: 'Current password is incorrect.' };
  }

  if (currentPassword === nextPassword) {
    return { ok: false, status: 400, error: 'New password must be different from current password.' };
  }

  const nextPasswordHash = await hashPassword(nextPassword);

  await prisma.adminUser.update({
    where: { id: session.adminUserId },
    data: { passwordHash: nextPasswordHash }
  });
  await revokeActiveAdminSessions(session.adminUserId, { exceptSessionId: session.id });

  return {
    ok: true,
    message: 'Password changed successfully.'
  };
};

export const updateAdminProfileImageBySessionToken = async (sessionToken, profileImageUrl) => {
  const session = await getActiveSession(sessionToken);
  if (!session || !session.adminUser?.isActive) {
    return { ok: false, status: 401, error: 'Unauthorized access. Please login again.' };
  }

  const updated = await prisma.adminUser.update({
    where: { id: session.adminUserId },
    data: {
      profileImageUrl: String(profileImageUrl || '').trim()
    }
  });

  return {
    ok: true,
    user: {
      id: updated.id,
      fullName: updated.fullName || 'Admin User',
      email: updated.email,
      profileImageUrl: updated.profileImageUrl || ''
    },
    message: 'Profile image updated successfully.'
  };
};
