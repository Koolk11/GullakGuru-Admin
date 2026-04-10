import { prisma } from '../../../lib/prisma';

const toTopicSlug = (value) =>
  String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const buildTopicProgressFromLessonIds = (lessonIds, progressMap) => {
  const totalLessons = lessonIds.length;
  const completedLessons = lessonIds.filter((lessonId) => progressMap.get(lessonId)?.status === 'COMPLETED').length;
  const inProgressLessons = lessonIds.filter((lessonId) => progressMap.get(lessonId)?.status === 'IN_PROGRESS').length;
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

export const getStudentProgressForWeb = async ({ studentId }) => {
  const safeStudentId = String(studentId || '').trim();
  if (!safeStudentId) {
    return { ok: false, status: 400, error: 'Invalid student id.' };
  }

  const topics = await prisma.topic.findMany({
    orderBy: [{ updatedAt: 'desc' }, { createdAt: 'desc' }],
    select: {
      id: true,
      title: true,
      lessons: {
        select: { id: true }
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

  const topicProgress = topics.map((topic) => {
    const lessonIds = topic.lessons.map((lesson) => lesson.id);
    const progress = buildTopicProgressFromLessonIds(lessonIds, progressMap);

    return {
      topicId: topic.id,
      topicSlug: toTopicSlug(topic.title),
      topicTitle: topic.title,
      ...progress
    };
  });

  const completedTopics = topicProgress.filter((item) => item.status === 'COMPLETED').length;
  const inProgressTopics = topicProgress.filter((item) => item.status === 'IN_PROGRESS').length;

  const quizAttempts = await prisma.studentQuizAttempt.findMany({
    where: {
      studentUserId: safeStudentId,
      status: 'COMPLETED'
    },
    include: {
      quiz: {
        select: {
          id: true,
          title: true
        }
      }
    },
    orderBy: [{ submittedAt: 'desc' }, { createdAt: 'desc' }]
  });

  const latestAttemptByQuizId = new Map();
  for (const attempt of quizAttempts) {
    if (!latestAttemptByQuizId.has(attempt.quizId)) {
      latestAttemptByQuizId.set(attempt.quizId, attempt);
    }
  }

  const completedQuizzes = Array.from(latestAttemptByQuizId.values()).map((attempt) => ({
    attemptId: attempt.id,
    quizId: attempt.quiz.id,
    title: attempt.quiz.title,
    score: attempt.score,
    totalQuestions: attempt.totalQuestions,
    correctAnswers: attempt.correctAnswers,
    incorrectAnswers: attempt.incorrectAnswers,
    answeredQuestions: attempt.answeredQuestions,
    scorePercent: attempt.scorePercent,
    completedAt: attempt.submittedAt.toISOString()
  }));

  return {
    ok: true,
    stats: {
      completedTopics,
      inProgressTopics,
      completedQuizzes: completedQuizzes.length
    },
    topicProgress,
    completedQuizzes
  };
};
