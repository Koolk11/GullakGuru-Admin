import { prisma } from '../../../lib/prisma';
import { getFirebaseMessaging } from '../../shared/firebaseAdmin';

const normalizeToken = (value) => String(value || '').trim();
const normalizeDeviceId = (value) => {
  const raw = String(value || '').trim();
  return raw ? raw.slice(0, 120) : null;
};
const normalizeUserAgent = (value) => {
  const raw = String(value || '').trim();
  return raw ? raw.slice(0, 512) : null;
};

const ensureStudentId = (studentId) => {
  const safeStudentId = String(studentId || '').trim();
  if (!safeStudentId) return { ok: false, status: 400, error: 'Invalid student id.' };
  return { ok: true, studentId: safeStudentId };
};

const ensureFcmToken = (fcmToken) => {
  const safeToken = normalizeToken(fcmToken);
  if (!safeToken) return { ok: false, status: 400, error: 'fcmToken is required.' };
  return { ok: true, fcmToken: safeToken };
};

const toPositiveInteger = (value, fallback) => {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed <= 0) return fallback;
  return Math.floor(parsed);
};

const mapNotificationItem = (item) => ({
  id: item.id,
  type: item.type,
  title: item.title,
  message: item.message,
  route: item.route || null,
  read: Boolean(item.isRead),
  readAt: item.readAt ? item.readAt.toISOString() : null,
  timestamp: item.createdAt.toISOString()
});

export const subscribeStudentPushToken = async ({ studentId, fcmToken, deviceId, userAgent }) => {
  const studentValidation = ensureStudentId(studentId);
  if (!studentValidation.ok) return studentValidation;

  const tokenValidation = ensureFcmToken(fcmToken);
  if (!tokenValidation.ok) return tokenValidation;

  const record = await prisma.studentNotificationSubscription.upsert({
    where: {
      studentUserId_fcmToken: {
        studentUserId: studentValidation.studentId,
        fcmToken: tokenValidation.fcmToken
      }
    },
    update: {
      isActive: true,
      deviceId: normalizeDeviceId(deviceId),
      userAgent: normalizeUserAgent(userAgent),
      lastSeenAt: new Date()
    },
    create: {
      studentUserId: studentValidation.studentId,
      fcmToken: tokenValidation.fcmToken,
      deviceId: normalizeDeviceId(deviceId),
      userAgent: normalizeUserAgent(userAgent),
      isActive: true,
      lastSeenAt: new Date()
    }
  });

  const totalSubscriptions = await prisma.studentNotificationSubscription.count({
    where: {
      studentUserId: studentValidation.studentId,
      isActive: true
    }
  });

  return {
    ok: true,
    message: 'Notification subscription saved.',
    data: {
      subscriptionId: record.id,
      totalSubscriptions
    }
  };
};

export const unsubscribeStudentPushToken = async ({ studentId, fcmToken }) => {
  const studentValidation = ensureStudentId(studentId);
  if (!studentValidation.ok) return studentValidation;

  const tokenValidation = ensureFcmToken(fcmToken);
  if (!tokenValidation.ok) return tokenValidation;

  const result = await prisma.studentNotificationSubscription.updateMany({
    where: {
      studentUserId: studentValidation.studentId,
      fcmToken: tokenValidation.fcmToken,
      isActive: true
    },
    data: {
      isActive: false,
      lastSeenAt: new Date()
    }
  });

  const totalSubscriptions = await prisma.studentNotificationSubscription.count({
    where: {
      studentUserId: studentValidation.studentId,
      isActive: true
    }
  });

  return {
    ok: true,
    message: result.count > 0 ? 'Notification subscription removed.' : 'Subscription not found.',
    data: {
      removed: result.count > 0,
      totalSubscriptions
    }
  };
};

const INVALID_TOKEN_ERROR_CODES = new Set([
  'messaging/invalid-registration-token',
  'messaging/registration-token-not-registered'
]);

const getActiveStudentSubscriptions = async (studentId) =>
  prisma.studentNotificationSubscription.findMany({
    where: {
      studentUserId: studentId,
      isActive: true
    },
    select: {
      id: true,
      fcmToken: true
    },
    orderBy: [{ updatedAt: 'desc' }]
  });

const deactivateInvalidSubscriptions = async (subscriptions, response) => {
  const invalidSubscriptionIds = response.responses
    .map((result, index) => ({ result, index }))
    .filter(({ result }) => INVALID_TOKEN_ERROR_CODES.has(result.error?.code))
    .map(({ index }) => subscriptions[index]?.id)
    .filter(Boolean);

  if (!invalidSubscriptionIds.length) {
    return 0;
  }

  const cleanup = await prisma.studentNotificationSubscription.updateMany({
    where: {
      id: { in: invalidSubscriptionIds }
    },
    data: {
      isActive: false,
      lastSeenAt: new Date()
    }
  });

  return cleanup.count;
};

const sendPushToStudentSubscriptions = async ({ studentId, title, body, route, data = {} }) => {
  const subscriptions = await getActiveStudentSubscriptions(studentId);
  if (!subscriptions.length) {
    return {
      ok: false,
      status: 404,
      error: 'No active notification subscriptions found for this student.',
      data: {
        sent: 0,
        failed: 0,
        removedInvalidCount: 0
      }
    };
  }

  const response = await getFirebaseMessaging().sendEachForMulticast({
    tokens: subscriptions.map((item) => item.fcmToken),
    notification: {
      title,
      body
    },
    webpush: {
      fcmOptions: {
        link: route
      }
    },
    data: {
      route,
      ...Object.entries(data).reduce((accumulator, [key, value]) => {
        if (value === undefined || value === null) return accumulator;
        accumulator[key] = String(value);
        return accumulator;
      }, {})
    }
  });

  const removedInvalidCount = await deactivateInvalidSubscriptions(subscriptions, response);

  return {
    ok: true,
    data: {
      sent: response.successCount,
      failed: response.failureCount,
      removedInvalidCount
    }
  };
};

export const sendStudentTestPushNotification = async ({ studentId, title, body, route }) => {
  const studentValidation = ensureStudentId(studentId);
  if (!studentValidation.ok) return studentValidation;

  const subscriptions = await prisma.studentNotificationSubscription.findMany({
    where: {
      studentUserId: studentValidation.studentId,
      isActive: true
    },
    select: {
      id: true,
      fcmToken: true
    },
    orderBy: [{ updatedAt: 'desc' }]
  });

  if (!subscriptions.length) {
    return { ok: false, status: 404, error: 'No active notification subscriptions found for this student.' };
  }

  const safeTitle = String(title || '').trim() || 'GullakGuru Reminder';
  const safeBody = String(body || '').trim() || 'Continue your learning streak today.';
  const safeRoute = String(route || '').trim() || '/dashboard';

  await prisma.studentNotification.create({
    data: {
      studentUserId: studentValidation.studentId,
      type: 'PUSH_TEST',
      title: safeTitle,
      message: safeBody,
      route: safeRoute
    }
  });

  const pushResult = await sendPushToStudentSubscriptions({
    studentId: studentValidation.studentId,
    title: safeTitle,
    body: safeBody,
    route: safeRoute,
    data: {
      type: 'test_notification'
    }
  });

  return {
    ok: true,
    message: 'Test push notification processed.',
    data: pushResult.data
  };
};

export const createStudentNotification = async ({ studentId, type, title, message, route }) => {
  const studentValidation = ensureStudentId(studentId);
  if (!studentValidation.ok) return studentValidation;

  const safeTitle = String(title || '').trim();
  const safeMessage = String(message || '').trim();
  const safeType = String(type || '').trim().toUpperCase() || 'GENERAL';
  const safeRoute = String(route || '').trim() || null;

  if (!safeTitle) {
    return { ok: false, status: 400, error: 'title is required.' };
  }
  if (!safeMessage) {
    return { ok: false, status: 400, error: 'message is required.' };
  }

  const created = await prisma.studentNotification.create({
    data: {
      studentUserId: studentValidation.studentId,
      type: safeType,
      title: safeTitle,
      message: safeMessage,
      route: safeRoute
    }
  });

  return {
    ok: true,
    message: 'Notification created successfully.',
    item: mapNotificationItem(created)
  };
};

export const createAndSendStudentNotification = async ({ studentId, type, title, message, route, pushData = {} }) => {
  const created = await createStudentNotification({
    studentId,
    type,
    title,
    message,
    route
  });

  if (!created.ok) {
    return created;
  }

  const pushResult = await sendPushToStudentSubscriptions({
    studentId: String(studentId || '').trim(),
    title: created.item.title,
    body: created.item.message,
    route: created.item.route || '/dashboard',
    data: {
      type: created.item.type,
      notificationId: created.item.id,
      ...pushData
    }
  }).catch((error) => {
    console.error('Failed to send student push notification:', error);
    return {
      ok: false,
      error: 'Push delivery failed.'
    };
  });

  return {
    ...created,
    push: pushResult?.ok
      ? pushResult.data
      : {
          sent: 0,
          failed: 0,
          removedInvalidCount: 0
        },
    pushError: pushResult?.ok ? null : pushResult?.error || null
  };
};

export const getStudentNotifications = async ({ studentId, page = 1, pageSize = 10, unreadOnly = false }) => {
  const studentValidation = ensureStudentId(studentId);
  if (!studentValidation.ok) return studentValidation;

  const safePageSize = Math.min(50, toPositiveInteger(pageSize, 10));
  const safePage = toPositiveInteger(page, 1);
  const where = {
    studentUserId: studentValidation.studentId,
    ...(unreadOnly ? { isRead: false } : {})
  };

  const [totalItems, totalAll, totalUnread, rows] = await Promise.all([
    prisma.studentNotification.count({ where }),
    prisma.studentNotification.count({
      where: {
        studentUserId: studentValidation.studentId
      }
    }),
    prisma.studentNotification.count({
      where: {
        studentUserId: studentValidation.studentId,
        isRead: false
      }
    }),
    prisma.studentNotification.findMany({
      where,
      orderBy: [{ createdAt: 'desc' }],
      skip: (safePage - 1) * safePageSize,
      take: safePageSize
    })
  ]);

  const totalPages = Math.max(1, Math.ceil(totalItems / safePageSize));
  const normalizedPage = Math.min(safePage, totalPages);
  const normalizedRows =
    normalizedPage === safePage
      ? rows
      : await prisma.studentNotification.findMany({
          where,
          orderBy: [{ createdAt: 'desc' }],
          skip: (normalizedPage - 1) * safePageSize,
          take: safePageSize
        });

  return {
    ok: true,
    stats: {
      totalNotifications: totalAll,
      unread: totalUnread
    },
    items: normalizedRows.map(mapNotificationItem),
    pagination: {
      page: normalizedPage,
      pageSize: safePageSize,
      totalItems,
      totalPages,
      hasPrev: normalizedPage > 1,
      hasNext: normalizedPage < totalPages
    }
  };
};

export const markAllStudentNotificationsRead = async ({ studentId }) => {
  const studentValidation = ensureStudentId(studentId);
  if (!studentValidation.ok) return studentValidation;

  const result = await prisma.studentNotification.updateMany({
    where: {
      studentUserId: studentValidation.studentId,
      isRead: false
    },
    data: {
      isRead: true,
      readAt: new Date()
    }
  });

  const unread = await prisma.studentNotification.count({
    where: {
      studentUserId: studentValidation.studentId,
      isRead: false
    }
  });

  return {
    ok: true,
    message: 'All notifications marked as read.',
    data: {
      updatedCount: result.count,
      unread
    }
  };
};

export const markStudentNotificationRead = async ({ studentId, notificationId }) => {
  const studentValidation = ensureStudentId(studentId);
  if (!studentValidation.ok) return studentValidation;

  const safeNotificationId = String(notificationId || '').trim();
  if (!safeNotificationId) {
    return { ok: false, status: 400, error: 'notificationId is required.' };
  }

  const existing = await prisma.studentNotification.findFirst({
    where: {
      id: safeNotificationId,
      studentUserId: studentValidation.studentId
    }
  });

  if (!existing) {
    return { ok: false, status: 404, error: 'Notification not found.' };
  }

  const updated =
    existing.isRead
      ? existing
      : await prisma.studentNotification.update({
          where: { id: existing.id },
          data: {
            isRead: true,
            readAt: new Date()
          }
        });

  const unread = await prisma.studentNotification.count({
    where: {
      studentUserId: studentValidation.studentId,
      isRead: false
    }
  });

  return {
    ok: true,
    message: 'Notification marked as read.',
    item: mapNotificationItem(updated),
    stats: {
      unread
    }
  };
};
