import { prisma } from '../../../lib/prisma';
import { sendOtpEmail } from '../../email/sendOtpEmail';
import { createAndSendStudentNotification } from '../notifications/service';
import { generateOtp, generateSessionToken, hashPassword, hashText, normalizeEmail, verifyPassword } from '../../shared/security';

const STUDENT_SESSION_TTL_DAYS = 7;
const OTP_TTL_MINUTES = 10;
const OTP_MAX_ATTEMPTS = 5;
const OTP_BLOCK_MINUTES = 10;

const getLatestStudentOtpRecord = (email) =>
  prisma.studentPasswordResetOtp.findFirst({
    where: {
      email,
      usedAt: null,
      expiresAt: { gt: new Date() }
    },
    orderBy: { createdAt: 'desc' }
  });

const getActiveStudentSession = (sessionToken) =>
  prisma.studentSession.findFirst({
    where: {
      tokenHash: hashText(String(sessionToken || '')),
      revokedAt: null,
      expiresAt: { gt: new Date() }
    },
    select: {
      id: true,
      studentUserId: true,
      studentUser: {
        select: {
          id: true,
          profileImageUrl: true,
          firstName: true,
          lastName: true,
          grade: true,
          email: true,
          phone: true,
          address: true,
          gender: true,
          city: true,
          state: true,
          accountStatus: true,
          lifecycleStatus: true,
          reviewedAt: true,
          reviewedByAdminId: true,
          reviewNote: true,
          createdAt: true,
          updatedAt: true
        }
      }
    }
  });

const getActiveStudentSessionWithPasswordHash = (sessionToken) =>
  prisma.studentSession.findFirst({
    where: {
      tokenHash: hashText(String(sessionToken || '')),
      revokedAt: null,
      expiresAt: { gt: new Date() }
    },
    select: {
      id: true,
      studentUserId: true,
      studentUser: {
        select: {
          passwordHash: true
        }
      }
    }
  });

const mapStudent = (student) => ({
  id: student.id,
  profileImageUrl: student.profileImageUrl || '',
  firstName: student.firstName,
  lastName: student.lastName,
  grade: student.grade,
  email: student.email,
  phone: student.phone,
  address: student.address,
  gender: student.gender,
  city: student.city,
  state: student.state,
  accountStatus: student.accountStatus,
  lifecycleStatus: student.lifecycleStatus || 'ACTIVE',
  reviewedAt: student.reviewedAt ? student.reviewedAt.toISOString() : null,
  reviewNote: student.reviewNote || ''
});

export const signupStudent = async (payload = {}) => {
  const firstName = String(payload.firstName || '').trim();
  const lastName = String(payload.lastName || '').trim();
  const grade = String(payload.grade || '').trim();
  const email = normalizeEmail(payload.email);
  const phone = String(payload.phone || '').trim();
  const address = String(payload.address || '').trim();
  const gender = String(payload.gender || '').trim();
  const city = String(payload.city || '').trim();
  const state = String(payload.state || '').trim();
  const password = String(payload.password || '');
  const profileImageUrl = String(payload.profileImageUrl || '').trim();

  if (!profileImageUrl) {
    return {
      ok: false,
      status: 400,
      error: 'Profile image is required.'
    };
  }

  const existing = await prisma.studentUser.findFirst({
    where: {
      OR: [{ email }, { phone }]
    }
  });

  if (existing) {
    return {
      ok: false,
      status: 409,
      error: 'An account already exists with this email or phone number.'
    };
  }

  const passwordHash = await hashPassword(password);
  const created = await prisma.studentUser.create({
    data: {
      profileImageUrl,
      firstName,
      lastName,
      grade,
      email,
      phone,
      address,
      gender,
      city,
      state,
      passwordHash,
      accountStatus: 'PENDING_REVIEW'
    }
  });

  return {
    ok: true,
    message: 'Signup successful. Your account is under review and will be activated after admin approval.',
    student: mapStudent(created)
  };
};

export const loginStudent = async (payload = {}) => {
  const email = normalizeEmail(payload.email);
  const password = String(payload.password || '');
  const student = await prisma.studentUser.findUnique({
    where: { email }
  });

  if (!student) {
    return {
      ok: false,
      status: 401,
      error: 'Invalid credentials. Please check email and password.'
    };
  }

  const isPasswordValid = await verifyPassword(password, student.passwordHash);
  if (!isPasswordValid) {
    return {
      ok: false,
      status: 401,
      error: 'Invalid credentials. Please check email and password.'
    };
  }

  if (student.accountStatus === 'PENDING_REVIEW') {
    return {
      ok: false,
      status: 403,
      error: 'Your account is under review. You can login after admin approval.',
      accountStatus: student.accountStatus
    };
  }

  if (student.accountStatus === 'REJECTED') {
    return {
      ok: false,
      status: 403,
      error: 'Your account is not approved. Please contact support.',
      accountStatus: student.accountStatus
    };
  }

  if (student.lifecycleStatus === 'SUSPENDED') {
    return {
      ok: false,
      status: 403,
      error: 'Your account is suspended. Please contact support.',
      accountStatus: student.accountStatus,
      lifecycleStatus: student.lifecycleStatus
    };
  }

  const sessionToken = generateSessionToken();
  const expiresAt = new Date(Date.now() + STUDENT_SESSION_TTL_DAYS * 24 * 60 * 60 * 1000);
  await prisma.$transaction(async (tx) => {
    await tx.studentSession.updateMany({
      where: {
        studentUserId: student.id,
        revokedAt: null
      },
      data: {
        revokedAt: new Date()
      }
    });

    await tx.studentSession.create({
      data: {
        tokenHash: hashText(sessionToken),
        expiresAt,
        studentUserId: student.id
      }
    });
  });

  return {
    ok: true,
    message: `Welcome ${student.firstName}, login successful.`,
    student: mapStudent(student),
    accessToken: sessionToken,
    session: {
      expiresAt: expiresAt.toISOString()
    }
  };
};

export const createStudentPasswordResetOtp = async ({ email }) => {
  const normalizedEmail = normalizeEmail(email);
  const student = await prisma.studentUser.findUnique({
    where: { email: normalizedEmail }
  });

  if (!student) {
    return {
      ok: false,
      status: 404,
      error: 'Email does not exist.'
    };
  }

  const otp = generateOtp();
  const expiresAt = new Date(Date.now() + OTP_TTL_MINUTES * 60 * 1000);
  const otpRecord = await prisma.studentPasswordResetOtp.create({
    data: {
      email: normalizedEmail,
      otpHash: hashText(otp),
      expiresAt,
      studentUserId: student.id
    }
  });

  try {
    await sendOtpEmail({
      toEmail: normalizedEmail,
      otp,
      expiryMinutes: OTP_TTL_MINUTES,
      appName: 'Gullak Guru Web'
    });
  } catch (error) {
    console.error('Failed to send student OTP email:', error);
    await prisma.studentPasswordResetOtp.delete({
      where: { id: otpRecord.id }
    });
    return { ok: false, status: 500, error: 'Unable to send OTP email. Please try again.' };
  }

  return {
    ok: true,
    message: 'OTP has been sent successfully.',
    devOtp: process.env.NODE_ENV === 'production' ? undefined : otp
  };
};

export const verifyStudentPasswordResetOtp = async ({ email, otp }) => {
  const normalizedEmail = normalizeEmail(email);
  const otpHash = hashText(String(otp || ''));
  const latestRecord = await getLatestStudentOtpRecord(normalizedEmail);

  if (!latestRecord) {
    return { ok: false, error: 'Invalid or expired OTP. Please try again.' };
  }

  if (latestRecord.blockedUntil && latestRecord.blockedUntil > new Date()) {
    return { ok: false, error: 'Too many wrong attempts. Please wait and try again.' };
  }

  if (latestRecord.otpHash !== otpHash) {
    const nextAttemptCount = latestRecord.attemptCount + 1;
    const shouldBlock = nextAttemptCount >= OTP_MAX_ATTEMPTS;
    await prisma.studentPasswordResetOtp.update({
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

export const resetStudentPasswordWithOtp = async ({ email, otp, newPassword }) => {
  const normalizedEmail = normalizeEmail(email);
  const otpHash = hashText(String(otp || ''));
  const record = await getLatestStudentOtpRecord(normalizedEmail);

  if (!record || record.otpHash !== otpHash) {
    return { ok: false, error: 'Invalid or expired OTP. Please try again.' };
  }

  if (record.blockedUntil && record.blockedUntil > new Date()) {
    return { ok: false, error: 'Too many wrong attempts. Please wait and try again.' };
  }

  if (!record.studentUserId) {
    return { ok: false, error: 'Account not found. Please request OTP again.' };
  }

  const nextPasswordHash = await hashPassword(String(newPassword || ''));

  await prisma.$transaction([
    prisma.studentUser.update({
      where: { id: record.studentUserId },
      data: { passwordHash: nextPasswordHash }
    }),
    prisma.studentPasswordResetOtp.update({
      where: { id: record.id },
      data: { usedAt: new Date() }
    }),
    prisma.studentSession.updateMany({
      where: {
        studentUserId: record.studentUserId,
        revokedAt: null
      },
      data: {
        revokedAt: new Date()
      }
    })
  ]);

  return { ok: true, message: 'Password reset successful. Please sign in again.' };
};

export const logoutStudentBySessionToken = async (sessionToken) => {
  const token = String(sessionToken || '').trim();
  if (!token) {
    return { ok: true };
  }

  await prisma.studentSession.updateMany({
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

export const getStudentProfileBySessionToken = async (sessionToken) => {
  const session = await getActiveStudentSession(sessionToken);
  if (!session?.studentUser) {
    return { ok: false, status: 401, error: 'Unauthorized access. Please login again.' };
  }

  return {
    ok: true,
    student: mapStudent(session.studentUser)
  };
};

export const updateStudentProfileBySessionToken = async (sessionToken, payload = {}) => {
  const session = await getActiveStudentSession(sessionToken);
  if (!session?.studentUser) {
    return { ok: false, status: 401, error: 'Unauthorized access. Please login again.' };
  }

  try {
    const updated = await prisma.studentUser.update({
      where: { id: session.studentUserId },
      data: {
        firstName: String(payload.firstName || '').trim(),
        lastName: String(payload.lastName || '').trim(),
        grade: String(payload.grade || '').trim(),
        email: normalizeEmail(payload.email),
        phone: String(payload.phone || '').trim(),
        address: String(payload.address || '').trim(),
        gender: String(payload.gender || '').trim().toLowerCase(),
        city: String(payload.city || '').trim(),
        state: String(payload.state || '').trim(),
        ...(payload.profileImageUrl ? { profileImageUrl: String(payload.profileImageUrl).trim() } : {})
      }
    });

    return {
      ok: true,
      student: mapStudent(updated),
      message: 'Profile updated successfully.'
    };
  } catch (error) {
    if (error?.code === 'P2002') {
      const target = Array.isArray(error?.meta?.target) ? error.meta.target.join(',') : String(error?.meta?.target || '');
      if (target.includes('email')) {
        return { ok: false, status: 409, error: 'This email is already used by another account.' };
      }
      if (target.includes('phone')) {
        return { ok: false, status: 409, error: 'This mobile number is already used by another account.' };
      }
      return { ok: false, status: 409, error: 'A unique field value is already used by another account.' };
    }
    throw error;
  }
};

export const changeStudentPasswordBySessionToken = async (sessionToken, payload = {}) => {
  const session = await getActiveStudentSessionWithPasswordHash(sessionToken);
  if (!session?.studentUser) {
    return { ok: false, status: 401, error: 'Unauthorized access. Please login again.' };
  }

  const currentPassword = String(payload.currentPassword || '');
  const nextPassword = String(payload.password || '');
  const currentValid = await verifyPassword(currentPassword, session.studentUser.passwordHash);

  if (!currentValid) {
    return { ok: false, status: 400, error: 'Current password is incorrect.' };
  }

  if (currentPassword === nextPassword) {
    return { ok: false, status: 400, error: 'New password must be different from current password.' };
  }

  const nextPasswordHash = await hashPassword(nextPassword);

  await prisma.studentUser.update({
    where: { id: session.studentUserId },
    data: { passwordHash: nextPasswordHash }
  });
  await prisma.studentSession.updateMany({
    where: {
      studentUserId: session.studentUserId,
      revokedAt: null,
      id: {
        not: session.id
      }
    },
    data: {
      revokedAt: new Date()
    }
  });

  return {
    ok: true,
    message: 'Password changed successfully.'
  };
};

export const reviewStudentAccount = async ({ studentId, status, reviewNote, reviewedByAdminId }) => {
  const nextStatus = String(status || '').trim().toUpperCase();
  if (!['APPROVED', 'REJECTED'].includes(nextStatus)) {
    return {
      ok: false,
      status: 400,
      error: 'Invalid status. Use APPROVED or REJECTED.'
    };
  }

  const updated = await prisma.studentUser.update({
    where: { id: String(studentId || '') },
    data: {
      accountStatus: nextStatus,
      reviewedAt: new Date(),
      reviewedByAdminId: String(reviewedByAdminId || '').trim() || null,
      reviewNote: String(reviewNote || '').trim() || null
    }
  });

  const notificationPayload =
    nextStatus === 'APPROVED'
      ? {
          type: 'ACCOUNT_APPROVED',
          title: 'Account approved',
          message: 'Your Gullak Guru account has been approved. You can now log in and start learning.',
          route: '/login'
        }
      : {
          type: 'ACCOUNT_REJECTED',
          title: 'Account review update',
          message:
            String(reviewNote || '').trim() ||
            'Your Gullak Guru account was not approved. Please contact support for more details.',
          route: '/login'
        };

  await createAndSendStudentNotification({
    studentId: updated.id,
    ...notificationPayload,
    pushData: {
      event: 'account_review',
      status: nextStatus
    }
  });

  return {
    ok: true,
    message: `Student account ${nextStatus.toLowerCase()} successfully.`,
    student: mapStudent(updated)
  };
};

export const listStudentsForAdmin = async ({ query, status, page = 1, pageSize = 10 }) => {
  const normalizedQuery = String(query || '').trim();
  const normalizedStatus = String(status || '')
    .trim()
    .toUpperCase();
  const allowedStatuses = new Set(['PENDING_REVIEW', 'APPROVED', 'REJECTED']);
  const where = {};

  if (allowedStatuses.has(normalizedStatus)) {
    where.accountStatus = normalizedStatus;
  }

  if (normalizedQuery) {
    where.OR = [
      { firstName: { contains: normalizedQuery, mode: 'insensitive' } },
      { lastName: { contains: normalizedQuery, mode: 'insensitive' } },
      { email: { contains: normalizedQuery, mode: 'insensitive' } },
      { phone: { contains: normalizedQuery, mode: 'insensitive' } }
    ];
  }

  const safePage = Math.max(1, Number(page) || 1);
  const safePageSize = Math.min(50, Math.max(1, Number(pageSize) || 10));
  const skip = (safePage - 1) * safePageSize;

  const [items, totalItems] = await prisma.$transaction([
    prisma.studentUser.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take: safePageSize
    }),
    prisma.studentUser.count({ where })
  ]);

  const totalPages = Math.max(1, Math.ceil(totalItems / safePageSize));

  return {
    ok: true,
    items: items.map((item) => ({
      ...mapStudent(item),
      joinedAt: item.createdAt.toISOString()
    })),
    pagination: {
      page: safePage,
      pageSize: safePageSize,
      totalItems,
      totalPages
    }
  };
};

export const getStudentDetailForAdmin = async ({ studentId }) => {
  const safeStudentId = String(studentId || '').trim();
  if (!safeStudentId) {
    return { ok: false, status: 400, error: 'Invalid student id.' };
  }

  const student = await prisma.studentUser.findUnique({
    where: { id: safeStudentId }
  });

  if (!student) {
    return { ok: false, status: 404, error: 'Student not found.' };
  }

  return {
    ok: true,
    student: {
      ...mapStudent(student),
      joinedAt: student.createdAt.toISOString(),
      updatedAt: student.updatedAt.toISOString()
    }
  };
};

export const updateStudentLifecycleStatus = async ({ studentId, status }) => {
  const nextStatus = String(status || '').trim().toUpperCase();
  if (!['ACTIVE', 'SUSPENDED'].includes(nextStatus)) {
    return {
      ok: false,
      status: 400,
      error: 'Invalid lifecycle status. Use ACTIVE or SUSPENDED.'
    };
  }

  const updated = await prisma.studentUser.update({
    where: { id: String(studentId || '') },
    data: {
      lifecycleStatus: nextStatus
    }
  });

  const notificationPayload =
    nextStatus === 'ACTIVE'
      ? {
          type: 'ACCOUNT_REACTIVATED',
          title: 'Account reactivated',
          message: 'Your Gullak Guru account is active again. You can continue learning now.',
          route: '/dashboard'
        }
      : {
          type: 'ACCOUNT_SUSPENDED',
          title: 'Account suspended',
          message: 'Your Gullak Guru account has been suspended. Please contact support for help.',
          route: '/login'
        };

  await createAndSendStudentNotification({
    studentId: updated.id,
    ...notificationPayload,
    pushData: {
      event: 'lifecycle_update',
      status: nextStatus
    }
  });

  return {
    ok: true,
    message: `Student ${nextStatus === 'ACTIVE' ? 're-activated' : 'suspended'} successfully.`,
    student: mapStudent(updated)
  };
};
