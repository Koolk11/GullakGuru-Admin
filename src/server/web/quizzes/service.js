import { prisma } from '../../../lib/prisma';

const formatDate = (value) => (value instanceof Date ? value.toISOString().slice(0, 10) : '');

const normalizeDifficultyLabel = (enumValue) => {
  if (enumValue === 'EASY') return 'Easy';
  if (enumValue === 'MEDIUM') return 'Medium';
  if (enumValue === 'HARD') return 'Hard';
  return '';
};

const normalizeLevelLabel = (enumValue) => {
  if (enumValue === 'ELEMENTARY') return 'Elementary';
  if (enumValue === 'MIDDLE_SCHOOL') return 'Middle School';
  if (enumValue === 'HIGH_SCHOOL') return 'High School';
  return '';
};

const ensureStudentForQuizWeb = ({ studentId }) => {
  const safeStudentId = String(studentId || '').trim();
  if (!safeStudentId) {
    return { ok: false, status: 400, error: 'Invalid student id.' };
  }
  return { ok: true, studentId: safeStudentId };
};

const mapQuizListItem = (quiz, attempts = 0) => {
  const questionCount = Array.isArray(quiz.questions) ? quiz.questions.length : 0;
  const durationMinutes = Math.max(5, questionCount * 3);

  return {
    id: quiz.id,
    title: quiz.title,
    topic: quiz.topic,
    difficultyLevel: normalizeDifficultyLabel(quiz.difficulty),
    level: normalizeLevelLabel(quiz.level),
    description: quiz.description || '',
    questionCount,
    durationMinutes,
    attempts,
    createdAt: formatDate(quiz.createdAt),
    updatedAt: formatDate(quiz.updatedAt)
  };
};

const mapQuizDetail = (quiz, attempts = 0) => {
  const questionCount = Array.isArray(quiz.questions) ? quiz.questions.length : 0;
  const durationMinutes = Math.max(5, questionCount * 3);

  return {
    id: quiz.id,
    title: quiz.title,
    topic: quiz.topic,
    difficultyLevel: normalizeDifficultyLabel(quiz.difficulty),
    level: normalizeLevelLabel(quiz.level),
    description: quiz.description || '',
    questionCount,
    durationMinutes,
    attempts,
    canStart: questionCount > 0,
    createdAt: formatDate(quiz.createdAt),
    updatedAt: formatDate(quiz.updatedAt)
  };
};

const mapQuizQuestionForStudent = (question, index) => ({
  id: question.id,
  order: Number(question.order || index + 1),
  prompt: question.question,
  options: [
    { id: 'A', text: question.optionA },
    { id: 'B', text: question.optionB },
    { id: 'C', text: question.optionC },
    { id: 'D', text: question.optionD }
  ]
});

const parseSubmittedAnswers = (answers) => {
  if (Array.isArray(answers)) {
    return answers.reduce((accumulator, item) => {
      const questionId = String(item?.questionId || '').trim();
      const selectedOptionId = String(item?.selectedOptionId || '').trim().toUpperCase();
      if (questionId && selectedOptionId) {
        accumulator[questionId] = selectedOptionId;
      }
      return accumulator;
    }, {});
  }

  if (answers && typeof answers === 'object') {
    return Object.entries(answers).reduce((accumulator, [questionId, selectedOptionId]) => {
      const safeQuestionId = String(questionId || '').trim();
      const safeSelectedOptionId = String(selectedOptionId || '').trim().toUpperCase();
      if (safeQuestionId && safeSelectedOptionId) {
        accumulator[safeQuestionId] = safeSelectedOptionId;
      }
      return accumulator;
    }, {});
  }

  return {};
};

const ensureQuizForWeb = async ({ quizId }) => {
  const safeQuizId = String(quizId || '').trim();
  if (!safeQuizId) {
    return { ok: false, status: 400, error: 'Invalid quiz id.' };
  }

  const quiz = await prisma.quiz.findUnique({
    where: { id: safeQuizId },
    include: {
      questions: {
        orderBy: [{ order: 'asc' }, { createdAt: 'asc' }]
      }
    }
  });

  if (!quiz) {
    return { ok: false, status: 404, error: 'Quiz not found.' };
  }

  return { ok: true, quiz };
};

export const listQuizzesForStudentWeb = async ({ studentId, query = '', topic = '', page = 1, pageSize = 10 }) => {
  const studentValidation = ensureStudentForQuizWeb({ studentId });
  if (!studentValidation.ok) {
    return studentValidation;
  }

  const safeQuery = String(query || '').trim();
  const safeTopic = String(topic || '').trim();
  const safePage = Number.isFinite(Number(page)) ? Math.max(1, Number(page)) : 1;
  const safePageSize = Number.isFinite(Number(pageSize)) ? Math.min(100, Math.max(1, Number(pageSize))) : 10;

  const where = {
    ...(safeQuery
      ? {
          OR: [{ title: { contains: safeQuery, mode: 'insensitive' } }, { topic: { contains: safeQuery, mode: 'insensitive' } }]
        }
      : {}),
    ...(safeTopic
      ? {
          topic: { equals: safeTopic, mode: 'insensitive' }
        }
      : {})
  };

  const [items, totalItems, allTopicsRows] = await Promise.all([
    prisma.quiz.findMany({
      where,
      include: {
        questions: {
          select: { id: true }
        }
      },
      orderBy: [{ updatedAt: 'desc' }, { createdAt: 'desc' }],
      skip: (safePage - 1) * safePageSize,
      take: safePageSize
    }),
    prisma.quiz.count({ where }),
    prisma.quiz.findMany({
      where: safeQuery
        ? {
            OR: [{ title: { contains: safeQuery, mode: 'insensitive' } }, { topic: { contains: safeQuery, mode: 'insensitive' } }]
          }
        : {},
      select: { topic: true }
    })
  ]);

  const distinctTopics = Array.from(
    new Set(
      allTopicsRows
        .map((row) => String(row.topic || '').trim())
        .filter(Boolean)
    )
  );

  const quizIdsOnPage = items.map((item) => item.id);
  const attemptRows = quizIdsOnPage.length
    ? await prisma.studentQuizAttempt.findMany({
        where: {
          studentUserId: studentValidation.studentId,
          quizId: { in: quizIdsOnPage }
        },
        select: {
          quizId: true
        }
      })
    : [];

  const attemptCountByQuizId = attemptRows.reduce((accumulator, row) => {
    accumulator[row.quizId] = (accumulator[row.quizId] || 0) + 1;
    return accumulator;
  }, {});

  return {
    ok: true,
    items: items.map((item) => mapQuizListItem(item, attemptCountByQuizId[item.id] || 0)),
    stats: {
      totalQuizzes: totalItems,
      visibleQuizzes: items.length,
      topics: distinctTopics
    },
    pagination: {
      page: safePage,
      pageSize: safePageSize,
      totalItems,
      totalPages: Math.max(1, Math.ceil(totalItems / safePageSize))
    }
  };
};

export const getQuizDetailForStudentWeb = async ({ studentId, quizId }) => {
  const studentValidation = ensureStudentForQuizWeb({ studentId });
  if (!studentValidation.ok) {
    return studentValidation;
  }

  const quizResult = await ensureQuizForWeb({ quizId });
  if (!quizResult.ok) {
    return quizResult;
  }

  const attempts = await prisma.studentQuizAttempt.count({
    where: {
      studentUserId: studentValidation.studentId,
      quizId: quizResult.quiz.id
    }
  });

  return {
    ok: true,
    item: mapQuizDetail(quizResult.quiz, attempts)
  };
};

export const listQuizQuestionsForStudentWeb = async ({ studentId, quizId }) => {
  const studentValidation = ensureStudentForQuizWeb({ studentId });
  if (!studentValidation.ok) {
    return studentValidation;
  }

  const quizResult = await ensureQuizForWeb({ quizId });
  if (!quizResult.ok) {
    return quizResult;
  }

  const attempts = await prisma.studentQuizAttempt.count({
    where: {
      studentUserId: studentValidation.studentId,
      quizId: quizResult.quiz.id
    }
  });

  const questions = (quizResult.quiz.questions || []).map(mapQuizQuestionForStudent);

  return {
    ok: true,
    quiz: mapQuizDetail(quizResult.quiz, attempts),
    items: questions
  };
};

export const submitQuizForStudentWeb = async ({ studentId, quizId, answers }) => {
  const studentValidation = ensureStudentForQuizWeb({ studentId });
  if (!studentValidation.ok) {
    return studentValidation;
  }

  const quizResult = await ensureQuizForWeb({ quizId });
  if (!quizResult.ok) {
    return quizResult;
  }

  const answerMap = parseSubmittedAnswers(answers);
  const questionRows = quizResult.quiz.questions || [];

  const questionResults = questionRows.map((question) => {
    const selectedOptionId = String(answerMap[question.id] || '').trim().toUpperCase();
    const correctOptionId = String(question.correctOptionId || '').trim().toUpperCase();
    const isCorrect = Boolean(selectedOptionId) && selectedOptionId === correctOptionId;

    return {
      questionId: question.id,
      prompt: question.question,
      selectedOptionId: selectedOptionId || null,
      correctOptionId,
      isCorrect,
      explanation: question.explanation || ''
    };
  });

  const totalQuestions = questionRows.length;
  const answeredQuestions = questionResults.filter((item) => Boolean(item.selectedOptionId)).length;
  const correctAnswers = questionResults.filter((item) => item.isCorrect).length;
  const incorrectAnswers = answeredQuestions - correctAnswers;
  const scorePercent = totalQuestions > 0 ? Math.round((correctAnswers / totalQuestions) * 100) : 0;
  const submittedAt = new Date();

  const persistedAttempt = await prisma.$transaction(async (transaction) => {
    const createdAttempt = await transaction.studentQuizAttempt.create({
      data: {
        studentUserId: studentValidation.studentId,
        quizId: quizResult.quiz.id,
        status: 'COMPLETED',
        score: correctAnswers,
        totalQuestions,
        correctAnswers,
        incorrectAnswers,
        answeredQuestions,
        scorePercent,
        submittedAt
      }
    });

    if (questionResults.length > 0) {
      await transaction.studentQuizAttemptAnswer.createMany({
        data: questionResults.map((result) => ({
          attemptId: createdAttempt.id,
          questionId: result.questionId,
          questionText: result.prompt,
          selectedOptionId: result.selectedOptionId,
          correctOptionId: result.correctOptionId,
          isCorrect: result.isCorrect
        }))
      });
    }

    return createdAttempt;
  });

  const attempts = await prisma.studentQuizAttempt.count({
    where: {
      studentUserId: studentValidation.studentId,
      quizId: quizResult.quiz.id
    }
  });

  return {
    ok: true,
    message: 'Quiz submitted successfully.',
    quiz: mapQuizDetail(quizResult.quiz, attempts),
    attempt: {
      id: persistedAttempt.id,
      submittedAt: persistedAttempt.submittedAt.toISOString()
    },
    result: {
      totalQuestions,
      answeredQuestions,
      correctAnswers,
      incorrectAnswers,
      scorePercent,
      questions: questionResults
    }
  };
};
