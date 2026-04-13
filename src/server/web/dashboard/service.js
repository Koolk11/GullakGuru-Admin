import { prisma } from '../../../lib/prisma';

const toTopicSlug = (value) =>
  String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const normalizeDifficultyLabel = (enumValue) => {
  if (enumValue === 'EASY') return 'Beginner';
  if (enumValue === 'MEDIUM') return 'Intermediate';
  if (enumValue === 'HARD') return 'Advanced';
  return 'Beginner';
};

const buildTopicProgressFromLessonIds = (lessonIds, progressMap) => {
  const totalLessons = lessonIds.length;
  const completedLessons = lessonIds.filter((lessonId) => progressMap.get(lessonId)?.status === 'COMPLETED').length;
  const inProgressLessons = lessonIds.filter((lessonId) => progressMap.get(lessonId)?.status === 'IN_PROGRESS').length;
  const completionPercent = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;

  let status = 'NOT_STARTED';
  if (totalLessons > 0 && completedLessons === totalLessons) status = 'COMPLETED';
  else if (completedLessons > 0 || inProgressLessons > 0) status = 'IN_PROGRESS';

  return {
    status,
    totalLessons,
    completedLessons,
    inProgressLessons,
    completionPercent
  };
};

const ensureStudentId = (studentId) => {
  const safeStudentId = String(studentId || '').trim();
  if (!safeStudentId) {
    return { ok: false, status: 400, error: 'Invalid student id.' };
  }
  return { ok: true, studentId: safeStudentId };
};

export const getStudentDashboardForWeb = async ({ studentId }) => {
  const studentValidation = ensureStudentId(studentId);
  if (!studentValidation.ok) {
    return studentValidation;
  }

  const safeStudentId = studentValidation.studentId;

  const topics = await prisma.topic.findMany({
    orderBy: [{ updatedAt: 'desc' }, { createdAt: 'desc' }],
    select: {
      id: true,
      title: true,
      description: true,
      mediaType: true,
      mediaUrl: true,
      lessons: {
        orderBy: [{ order: 'asc' }, { createdAt: 'asc' }],
        select: {
          id: true,
          mediaUrl: true
        }
      }
    }
  });

  const allLessonIds = topics.flatMap((topic) => topic.lessons.map((lesson) => lesson.id));
  const progressRows = allLessonIds.length
    ? await prisma.studentTopicLessonProgress.findMany({
        where: {
          studentUserId: safeStudentId,
          lessonId: { in: allLessonIds }
        },
        select: {
          lessonId: true,
          status: true
        }
      })
    : [];

  const progressMap = new Map(progressRows.map((row) => [row.lessonId, row]));

  const topicProgressRows = topics.map((topic) => {
    const lessonIds = topic.lessons.map((lesson) => lesson.id);
    const progress = buildTopicProgressFromLessonIds(lessonIds, progressMap);
    const previewMediaUrl =
      String(topic.mediaUrl || '').trim() || String(topic.lessons.find((lesson) => lesson.mediaUrl)?.mediaUrl || '').trim() || '';

    return {
      id: topic.id,
      slug: toTopicSlug(topic.title),
      title: topic.title,
      description: topic.description,
      tag: progress.status === 'COMPLETED' ? 'Completed' : progress.status === 'IN_PROGRESS' ? 'In Progress' : 'Core',
      mediaType: topic.mediaType,
      previewMediaUrl,
      progress
    };
  });

  const totalLessons = topicProgressRows.reduce((sum, item) => sum + item.progress.totalLessons, 0);
  const completedLessons = topicProgressRows.reduce((sum, item) => sum + item.progress.completedLessons, 0);
  const overallProgressPercent = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;
  const inProgressTopics = topicProgressRows.filter((item) => item.progress.status === 'IN_PROGRESS').length;

  const completedQuizzes = await prisma.studentQuizAttempt.count({
    where: {
      studentUserId: safeStudentId,
      status: 'COMPLETED'
    }
  });

  const recentQuizRows = await prisma.quiz.findMany({
    orderBy: [{ updatedAt: 'desc' }, { createdAt: 'desc' }],
    take: 6,
    include: {
      questions: {
        select: { id: true }
      }
    }
  });

  const recentQuizIds = recentQuizRows.map((quiz) => quiz.id);
  const quizAttemptRows = recentQuizIds.length
    ? await prisma.studentQuizAttempt.groupBy({
        by: ['quizId'],
        where: {
          studentUserId: safeStudentId,
          quizId: { in: recentQuizIds }
        },
        _count: { _all: true }
      })
    : [];

  const attemptCountByQuizId = quizAttemptRows.reduce((accumulator, row) => {
    accumulator[row.quizId] = Number(row._count?._all || 0);
    return accumulator;
  }, {});

  return {
    ok: true,
    overview: {
      overallProgressPercent,
      completedQuizzes,
      inProgressTopics
    },
    continueLearning: {
      totalTopics: topicProgressRows.length,
      items: topicProgressRows.slice(0, 6).map((topic) => ({
        id: topic.id,
        slug: topic.slug,
        title: topic.title,
        description: topic.description,
        tag: topic.tag,
        mediaType: topic.mediaType,
        previewMediaUrl: topic.previewMediaUrl,
        progressPercent: topic.progress.completionPercent
      }))
    },
    recentQuizzes: {
      items: recentQuizRows.map((quiz) => {
        const questionCount = Array.isArray(quiz.questions) ? quiz.questions.length : 0;
        const durationMinutes = Math.max(5, questionCount * 3);

        return {
          id: quiz.id,
          title: quiz.title,
          description: quiz.description || '',
          topic: quiz.topic,
          difficultyLabel: normalizeDifficultyLabel(quiz.difficulty),
          questionCount,
          durationMinutes,
          attempts: Number(attemptCountByQuizId[quiz.id] || 0)
        };
      })
    }
  };
};
