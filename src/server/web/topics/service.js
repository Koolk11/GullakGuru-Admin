import { prisma } from '../../../lib/prisma';

const formatDate = (value) => (value instanceof Date ? value.toISOString().slice(0, 10) : '');

const mapLessonWithProgress = (lesson, progressMap) => {
  const progress = progressMap.get(lesson.id);
  const status = progress?.status || 'NOT_STARTED';

  return {
    id: lesson.id,
    topicId: lesson.topicId,
    title: lesson.title,
    description: lesson.description,
    mediaType: lesson.mediaType,
    mediaUrl: lesson.mediaUrl,
    order: Number(lesson.order || 0),
    status,
    startedAt: progress?.startedAt ? progress.startedAt.toISOString() : null,
    completedAt: progress?.completedAt ? progress.completedAt.toISOString() : null,
    createdAt: formatDate(lesson.createdAt),
    updatedAt: formatDate(lesson.updatedAt)
  };
};

const buildTopicProgress = (lessons, progressMap) => {
  const totalLessons = lessons.length;
  const completedLessons = lessons.filter((lesson) => progressMap.get(lesson.id)?.status === 'COMPLETED').length;
  const inProgressLessons = lessons.filter((lesson) => progressMap.get(lesson.id)?.status === 'IN_PROGRESS').length;
  const completionPercent = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;

  let status = 'NOT_STARTED';
  if (totalLessons > 0 && completedLessons === totalLessons) status = 'COMPLETED';
  else if (completedLessons > 0 || inProgressLessons > 0) status = 'IN_PROGRESS';

  return {
    totalLessons,
    completedLessons,
    inProgressLessons,
    pendingLessons: Math.max(0, totalLessons - completedLessons - inProgressLessons),
    completionPercent,
    status
  };
};

const buildTopicProgressFromLessonIds = (lessonIds, progressMap) => {
  const totalLessons = lessonIds.length;
  const completedLessons = lessonIds.filter((lessonId) => progressMap.get(lessonId)?.status === 'COMPLETED').length;
  const inProgressLessons = lessonIds.filter((lessonId) => progressMap.get(lessonId)?.status === 'IN_PROGRESS').length;

  let status = 'NOT_STARTED';
  if (totalLessons > 0 && completedLessons === totalLessons) status = 'COMPLETED';
  else if (completedLessons > 0 || inProgressLessons > 0) status = 'IN_PROGRESS';

  return {
    status,
    totalLessons,
    completedLessons,
    inProgressLessons
  };
};

const getOverallTopicStatsForStudent = async (studentId) => {
  const topics = await prisma.topic.findMany({
    select: {
      id: true,
      lessons: {
        select: {
          id: true
        }
      }
    }
  });

  const lessonIds = topics.flatMap((topic) => topic.lessons.map((lesson) => lesson.id));
  const progressRows = lessonIds.length
    ? await prisma.studentTopicLessonProgress.findMany({
        where: {
          studentUserId: studentId,
          lessonId: { in: lessonIds }
        }
      })
    : [];

  const progressMap = new Map(progressRows.map((row) => [row.lessonId, row]));
  const topicProgresses = topics.map((topic) =>
    buildTopicProgressFromLessonIds(
      topic.lessons.map((lesson) => lesson.id),
      progressMap
    )
  );

  return {
    totalTopics: topics.length,
    coveredTopics: topicProgresses.filter((progress) => progress.completedLessons > 0 || progress.inProgressLessons > 0).length,
    completedTopics: topicProgresses.filter((progress) => progress.status === 'COMPLETED').length
  };
};

const ensureTopicForWeb = async (topicId) => {
  const safeTopicId = String(topicId || '').trim();
  if (!safeTopicId) {
    return { ok: false, status: 400, error: 'Invalid topic id.' };
  }

  const topic = await prisma.topic.findUnique({
    where: { id: safeTopicId }
  });

  if (!topic) {
    return { ok: false, status: 404, error: 'Topic not found.' };
  }

  return { ok: true, topic };
};

export const listTopicsForStudentWeb = async ({ studentId, query = '', page = 1, pageSize = 10 }) => {
  const safeStudentId = String(studentId || '').trim();
  if (!safeStudentId) {
    return { ok: false, status: 400, error: 'Invalid student id.' };
  }

  const safeQuery = String(query || '').trim();
  const safePage = Number.isFinite(Number(page)) ? Math.max(1, Number(page)) : 1;
  const safePageSize = Number.isFinite(Number(pageSize)) ? Math.min(100, Math.max(1, Number(pageSize))) : 10;
  const where = safeQuery
    ? {
        OR: [
          { title: { contains: safeQuery, mode: 'insensitive' } },
          { description: { contains: safeQuery, mode: 'insensitive' } }
        ]
      }
    : {};

  const [topics, totalItems, allTopicIdsForStats] = await Promise.all([
    prisma.topic.findMany({
      where,
      orderBy: [{ updatedAt: 'desc' }, { createdAt: 'desc' }],
      skip: (safePage - 1) * safePageSize,
      take: safePageSize
    }),
    prisma.topic.count({ where }),
    prisma.topic.findMany({
      where,
      select: { id: true }
    })
  ]);

  const topicIdsOnPage = topics.map((topic) => topic.id);
  const lessonsOnPage = topicIdsOnPage.length
    ? await prisma.topicLesson.findMany({
        where: {
          topicId: { in: topicIdsOnPage }
        },
        select: {
          id: true,
          topicId: true,
          mediaType: true,
          mediaUrl: true
        }
      })
    : [];

  const lessonIdsOnPage = lessonsOnPage.map((lesson) => lesson.id);
  const progressRows = lessonIdsOnPage.length
    ? await prisma.studentTopicLessonProgress.findMany({
        where: {
          studentUserId: safeStudentId,
          lessonId: { in: lessonIdsOnPage }
        }
      })
    : [];

  const progressMap = new Map(progressRows.map((row) => [row.lessonId, row]));
  const lessonIdsByTopicIdOnPage = lessonsOnPage.reduce((accumulator, lesson) => {
    if (!accumulator[lesson.topicId]) accumulator[lesson.topicId] = [];
    accumulator[lesson.topicId].push(lesson.id);
    return accumulator;
  }, {});
  const mediaTypesByTopicIdOnPage = lessonsOnPage.reduce((accumulator, lesson) => {
    if (!accumulator[lesson.topicId]) accumulator[lesson.topicId] = new Set();
    accumulator[lesson.topicId].add(String(lesson.mediaType || '').toLowerCase());
    return accumulator;
  }, {});

  const items = topics.map((topic) => {
    const lessonIdsForTopic = lessonIdsByTopicIdOnPage[topic.id] || [];
    const topicProgress = buildTopicProgressFromLessonIds(lessonIdsForTopic, progressMap);
    const mediaTypes = Array.from(mediaTypesByTopicIdOnPage[topic.id] || []);
    if (!mediaTypes.length && topic.mediaType) {
      mediaTypes.push(String(topic.mediaType).toLowerCase());
    }
    const firstLessonWithMedia = lessonsOnPage.find((lesson) => lesson.topicId === topic.id && String(lesson.mediaType || '').trim());
    const safeMediaUrl = String(topic.mediaUrl || '').trim();

    return {
      id: topic.id,
      slug: String(topic.title || '')
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, ''),
      title: topic.title,
      description: topic.description,
      mediaType: topic.mediaType,
      mediaUrl: safeMediaUrl || '',
      previewMediaUrl: safeMediaUrl || String(firstLessonWithMedia?.mediaUrl || '').trim() || '',
      mediaItems: mediaTypes.map((type, index) => ({
        id: `${topic.id}-media-${index + 1}`,
        type,
        url: ''
      })),
      createdAt: formatDate(topic.createdAt),
      updatedAt: formatDate(topic.updatedAt),
      lessonsCount: topicProgress.totalLessons,
      lessons: topicProgress.totalLessons,
      totalLessons: topicProgress.totalLessons,
      completedLessons: topicProgress.completedLessons,
      progress: topicProgress
    };
  });

  const topicIdsForStats = allTopicIdsForStats.map((item) => item.id);
  const allLessonsForStats = topicIdsForStats.length
    ? await prisma.topicLesson.findMany({
        where: {
          topicId: { in: topicIdsForStats }
        },
        select: {
          id: true,
          topicId: true
        }
      })
    : [];

  const allLessonIdsForStats = allLessonsForStats.map((lesson) => lesson.id);
  const allProgressRowsForStats = allLessonIdsForStats.length
    ? await prisma.studentTopicLessonProgress.findMany({
        where: {
          studentUserId: safeStudentId,
          lessonId: { in: allLessonIdsForStats }
        }
      })
    : [];

  const allProgressMapForStats = new Map(allProgressRowsForStats.map((row) => [row.lessonId, row]));
  const lessonIdsByTopicId = allLessonsForStats.reduce((accumulator, lesson) => {
    if (!accumulator[lesson.topicId]) accumulator[lesson.topicId] = [];
    accumulator[lesson.topicId].push(lesson.id);
    return accumulator;
  }, {});

  const topicProgressesForStats = topicIdsForStats.map((topicId) =>
    buildTopicProgressFromLessonIds(lessonIdsByTopicId[topicId] || [], allProgressMapForStats)
  );

  const stats = {
    totalTopics: totalItems,
    coveredTopics: topicProgressesForStats.filter((progress) => progress.completedLessons > 0 || progress.inProgressLessons > 0)
      .length,
    completedTopics: topicProgressesForStats.filter((progress) => progress.status === 'COMPLETED').length
  };

  return {
    ok: true,
    items,
    stats,
    pagination: {
      page: safePage,
      pageSize: safePageSize,
      totalItems,
      totalPages: Math.max(1, Math.ceil(totalItems / safePageSize))
    }
  };
};

export const getTopicDetailForStudentWeb = async ({ studentId, topicId }) => {
  const safeStudentId = String(studentId || '').trim();
  if (!safeStudentId) {
    return { ok: false, status: 400, error: 'Invalid student id.' };
  }

  const topicResult = await ensureTopicForWeb(topicId);
  if (!topicResult.ok) {
    return topicResult;
  }

  const lessons = await prisma.topicLesson.findMany({
    where: { topicId: topicResult.topic.id },
    orderBy: [{ order: 'asc' }, { createdAt: 'asc' }]
  });

  const lessonIds = lessons.map((lesson) => lesson.id);
  const progressRows = lessonIds.length
    ? await prisma.studentTopicLessonProgress.findMany({
        where: {
          studentUserId: safeStudentId,
          lessonId: { in: lessonIds }
        }
      })
    : [];

  const progressMap = new Map(progressRows.map((row) => [row.lessonId, row]));
  const lessonsWithProgress = lessons.map((lesson) => mapLessonWithProgress(lesson, progressMap));
  const topicProgress = buildTopicProgress(lessons, progressMap);
  const overallStats = await getOverallTopicStatsForStudent(safeStudentId);

  return {
    ok: true,
    topic: {
      id: topicResult.topic.id,
      title: topicResult.topic.title,
      description: topicResult.topic.description,
      mediaType: topicResult.topic.mediaType,
      mediaUrl: topicResult.topic.mediaUrl,
      mediaItems: Array.isArray(topicResult.topic.mediaItems) ? topicResult.topic.mediaItems : [],
      createdAt: formatDate(topicResult.topic.createdAt),
      updatedAt: formatDate(topicResult.topic.updatedAt),
      progress: topicProgress
    },
    lessons: lessonsWithProgress,
    stats: overallStats
  };
};

export const listTopicLessonsForStudentWeb = async ({ studentId, topicId }) => {
  const detail = await getTopicDetailForStudentWeb({ studentId, topicId });
  if (!detail.ok) {
    return detail;
  }

  return {
    ok: true,
    topic: detail.topic,
    items: detail.lessons,
    stats: detail.stats
  };
};

export const setLessonProgressForStudentWeb = async ({ studentId, topicId, lessonId, status }) => {
  const safeStudentId = String(studentId || '').trim();
  const safeTopicId = String(topicId || '').trim();
  const safeLessonId = String(lessonId || '').trim();
  const safeStatus = String(status || '').trim().toUpperCase();

  if (!safeStudentId) {
    return { ok: false, status: 400, error: 'Invalid student id.' };
  }
  if (!safeTopicId) {
    return { ok: false, status: 400, error: 'Invalid topic id.' };
  }
  if (!safeLessonId) {
    return { ok: false, status: 400, error: 'Invalid lesson id.' };
  }
  if (!['IN_PROGRESS', 'COMPLETED'].includes(safeStatus)) {
    return { ok: false, status: 400, error: 'Invalid progress status. Use IN_PROGRESS or COMPLETED.' };
  }

  const lesson = await prisma.topicLesson.findFirst({
    where: {
      id: safeLessonId,
      topicId: safeTopicId
    }
  });

  if (!lesson) {
    return { ok: false, status: 404, error: 'Lesson not found for this topic.' };
  }

  const now = new Date();
  const updated = await prisma.studentTopicLessonProgress.upsert({
    where: {
      studentUserId_lessonId: {
        studentUserId: safeStudentId,
        lessonId: safeLessonId
      }
    },
    update: {
      status: safeStatus,
      startedAt: safeStatus === 'IN_PROGRESS' ? now : undefined,
      completedAt: safeStatus === 'COMPLETED' ? now : null
    },
    create: {
      studentUserId: safeStudentId,
      lessonId: safeLessonId,
      status: safeStatus,
      startedAt: now,
      completedAt: safeStatus === 'COMPLETED' ? now : null
    }
  });

  const topicDetail = await getTopicDetailForStudentWeb({
    studentId: safeStudentId,
    topicId: safeTopicId
  });

  return {
    ok: true,
    message: safeStatus === 'COMPLETED' ? 'Lesson marked as completed.' : 'Lesson marked as in progress.',
    progress: {
      lessonId: updated.lessonId,
      status: updated.status,
      startedAt: updated.startedAt ? updated.startedAt.toISOString() : null,
      completedAt: updated.completedAt ? updated.completedAt.toISOString() : null
    },
    topic: topicDetail.ok ? topicDetail.topic : null,
    stats: topicDetail.ok ? topicDetail.stats : null
  };
};
