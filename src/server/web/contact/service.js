import { prisma } from '../../../lib/prisma';
import { sendContactUsEmail } from '../../email/sendContactUsEmail';
import { normalizeEmail } from '../../shared/security';

export const submitContactUsRequest = async ({ email, subject, message }) => {
  const normalizedEmail = normalizeEmail(email);
  const normalizedSubject = String(subject || '').trim();
  const normalizedMessage = String(message || '').trim();

  await sendContactUsEmail({
    fromEmail: normalizedEmail,
    subject: normalizedSubject,
    message: normalizedMessage
  });

  return {
    ok: true,
    message: 'Your request has been sent successfully. Our team will get back to you soon.'
  };
};

export const submitAuthenticatedStudentContactUsRequest = async ({ student, subject, message }) => {
  const safeStudentId = String(student?.id || '').trim();
  const safeEmail = normalizeEmail(student?.email || '');
  const safeFirstName = String(student?.firstName || '').trim();
  const safeLastName = String(student?.lastName || '').trim();
  const safeName = `${safeFirstName} ${safeLastName}`.trim() || 'Student';
  const safeSubject = String(subject || '').trim();
  const safeMessage = String(message || '').trim();
  const safePriority = 'TECHNICAL_AND_ACCOUNT_HELP';

  const created = await prisma.studentContactReport.create({
    data: {
      studentUserId: safeStudentId,
      name: safeName,
      email: safeEmail,
      priority: safePriority,
      subject: safeSubject,
      message: safeMessage
    }
  });

  return {
    ok: true,
    message: 'Your request has been submitted successfully.',
    report: {
      id: created.id,
      name: created.name,
      email: created.email,
      priority: created.priority,
      status: created.status,
      respondedAt: created.respondedAt ? created.respondedAt.toISOString() : null,
      respondedByAdminId: created.respondedByAdminId || null,
      subject: created.subject,
      message: created.message,
      attachmentUrls: Array.isArray(created.attachmentUrls) ? created.attachmentUrls : [],
      date: created.createdAt.toISOString()
    }
  };
};

export const submitAuthenticatedStudentContactUsRequestWithDetails = async ({
  student,
  email,
  priority,
  subject,
  message,
  attachmentUrls = []
}) => {
  const safeStudentId = String(student?.id || '').trim();
  const safeFirstName = String(student?.firstName || '').trim();
  const safeLastName = String(student?.lastName || '').trim();
  const safeName = `${safeFirstName} ${safeLastName}`.trim() || 'Student';
  const safeEmail = normalizeEmail(email || student?.email || '');
  const safePriority = String(priority || 'TECHNICAL_AND_ACCOUNT_HELP').trim().toUpperCase();
  const safeSubject = String(subject || '').trim();
  const safeMessage = String(message || '').trim();
  const safeAttachmentUrls = Array.isArray(attachmentUrls)
    ? attachmentUrls.map((item) => String(item || '').trim()).filter(Boolean)
    : [];

  const created = await prisma.studentContactReport.create({
    data: {
      studentUserId: safeStudentId,
      name: safeName,
      email: safeEmail,
      priority: safePriority,
      subject: safeSubject,
      message: safeMessage,
      attachmentUrls: safeAttachmentUrls
    }
  });

  return {
    ok: true,
    message: 'Your request has been submitted successfully.',
    report: {
      id: created.id,
      name: created.name,
      email: created.email,
      priority: created.priority,
      status: created.status,
      respondedAt: created.respondedAt ? created.respondedAt.toISOString() : null,
      respondedByAdminId: created.respondedByAdminId || null,
      subject: created.subject,
      message: created.message,
      attachmentUrls: Array.isArray(created.attachmentUrls) ? created.attachmentUrls : [],
      date: created.createdAt.toISOString()
    }
  };
};

export const listStudentContactReportsForAdmin = async ({ query, page = 1, pageSize = 10 }) => {
  const normalizedQuery = String(query || '').trim();
  const safePage = Math.max(1, Number(page) || 1);
  const safePageSize = Math.min(50, Math.max(1, Number(pageSize) || 10));
  const skip = (safePage - 1) * safePageSize;

  const where = normalizedQuery
    ? {
        OR: [
          { name: { contains: normalizedQuery, mode: 'insensitive' } },
          { email: { contains: normalizedQuery, mode: 'insensitive' } },
          { subject: { contains: normalizedQuery, mode: 'insensitive' } },
          { message: { contains: normalizedQuery, mode: 'insensitive' } }
        ]
      }
    : {};

  const [items, totalItems] = await prisma.$transaction([
    prisma.studentContactReport.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take: safePageSize
    }),
    prisma.studentContactReport.count({ where })
  ]);

  const totalPages = Math.max(1, Math.ceil(totalItems / safePageSize));

  return {
    ok: true,
    items: items.map((item) => ({
      id: item.id,
      name: item.name,
      email: item.email,
      priority: item.priority,
      subject: item.subject,
      message: item.message,
      attachmentUrls: Array.isArray(item.attachmentUrls) ? item.attachmentUrls : [],
      status: item.status,
      respondedAt: item.respondedAt ? item.respondedAt.toISOString() : null,
      respondedByAdminId: item.respondedByAdminId || null,
      createdAt: item.createdAt.toISOString(),
      date: item.createdAt.toISOString().slice(0, 10)
    })),
    pagination: {
      page: safePage,
      pageSize: safePageSize,
      totalItems,
      totalPages
    }
  };
};

export const updateStudentContactReportStatusForAdmin = async ({ reportId, adminId, status }) => {
  const safeReportId = String(reportId || '').trim();
  const safeAdminId = String(adminId || '').trim();
  const safeStatus = String(status || '').trim().toUpperCase();

  if (!safeReportId) {
    return { ok: false, status: 400, error: 'Invalid report id.' };
  }

  if (!safeAdminId) {
    return { ok: false, status: 401, error: 'Unauthorized access. Please login again.' };
  }

  if (!['PENDING', 'RESPONDED'].includes(safeStatus)) {
    return { ok: false, status: 400, error: 'Invalid status. Use PENDING or RESPONDED.' };
  }

  try {
    const updated = await prisma.studentContactReport.update({
      where: { id: safeReportId },
      data: {
        status: safeStatus,
        respondedAt: safeStatus === 'RESPONDED' ? new Date() : null,
        respondedByAdminId: safeStatus === 'RESPONDED' ? safeAdminId : null
      }
    });

    return {
      ok: true,
      report: {
        id: updated.id,
        status: updated.status,
        respondedAt: updated.respondedAt ? updated.respondedAt.toISOString() : null,
        respondedByAdminId: updated.respondedByAdminId || null
      },
      message: safeStatus === 'RESPONDED' ? 'Report marked as responded.' : 'Report marked as pending.'
    };
  } catch (error) {
    if (error?.code === 'P2025') {
      return { ok: false, status: 404, error: 'Report not found.' };
    }
    throw error;
  }
};
