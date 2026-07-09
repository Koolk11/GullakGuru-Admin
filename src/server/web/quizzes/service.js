import { prisma } from '../../../lib/prisma';

const formatDate = (value) => (value instanceof Date ? value.toISOString().slice(0, 10) : '');

const normalizeTextField = (value) => String(value || '').trim();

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
    quiz_title: quiz.title,
    learner: normalizeTextField(quiz.learner),
    category: normalizeTextField(quiz.category),
    topic: quiz.topic,
    difficulty: normalizeTextField(quiz.difficulty),
    difficultyLevel: normalizeTextField(quiz.difficulty),
    level: normalizeTextField(quiz.level),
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
    quiz_title: quiz.title,
    learner: normalizeTextField(quiz.learner),
    category: normalizeTextField(quiz.category),
    topic: quiz.topic,
    difficulty: normalizeTextField(quiz.difficulty),
    difficultyLevel: normalizeTextField(quiz.difficulty),
    level: normalizeTextField(quiz.level),
    description: quiz.description || '',
    questionCount,
    durationMinutes,
    attempts,
    canStart: questionCount > 0,
    createdAt: formatDate(quiz.createdAt),
    updatedAt: formatDate(quiz.updatedAt)
  };
};

const mapQuizQuestionForStudent = (quiz, question, index) => ({
  id: question.id,
  order: Number(question.order || index + 1),
  quiz_title: quiz.title,
  learner: normalizeTextField(quiz.learner),
  category: normalizeTextField(quiz.category),
  topic: quiz.topic,
  difficulty: normalizeTextField(quiz.difficulty),
  level: normalizeTextField(quiz.level),
  prompt: question.question,
  question: question.question,
  options: [
    { id: 'A', text: question.optionA, option_a: question.optionA },
    { id: 'B', text: question.optionB, option_b: question.optionB },
    { id: 'C', text: question.optionC, option_c: question.optionC },
    { id: 'D', text: question.optionD, option_d: question.optionD }
  ],
  option_a: question.optionA,
  option_b: question.optionB,
  option_c: question.optionC,
  option_d: question.optionD,
  correct_answer: question.correctOptionId,
  explanation: question.explanation || ''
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

export const listQuizzesForStudentWeb = async ({
  studentId,
  query = '',
  topic = '',
  category = '',
  learner = '',
  difficulty = '',
  level = '',
  page = 1,
  pageSize = 10
}) => {
  const studentValidation = ensureStudentForQuizWeb({ studentId });
  if (!studentValidation.ok) {
    return studentValidation;
  }

  const safeQuery = String(query || '').trim();
  const safeTopic = String(topic || '').trim();
  const safeCategory = String(category || '').trim();
  const safeLearner = String(learner || '').trim();
  const safeDifficulty = String(difficulty || '').trim();
  const safeLevel = String(level || '').trim();
  const safePage = Number.isFinite(Number(page)) ? Math.max(1, Number(page)) : 1;
  const safePageSize = Number.isFinite(Number(pageSize)) ? Math.min(100, Math.max(1, Number(pageSize))) : 10;

  const searchWhere = safeQuery
    ? {
        OR: [
          { title: { contains: safeQuery, mode: 'insensitive' } },
          { topic: { contains: safeQuery, mode: 'insensitive' } },
          { category: { contains: safeQuery, mode: 'insensitive' } },
          { learner: { contains: safeQuery, mode: 'insensitive' } },
          { difficulty: { contains: safeQuery, mode: 'insensitive' } },
          { level: { contains: safeQuery, mode: 'insensitive' } }
        ]
      }
    : {};

  const scopedFilterWhere = {
    ...searchWhere,
    ...(safeCategory
      ? {
          category: { contains: safeCategory, mode: 'insensitive' }
        }
      : {}),
    ...(safeLearner
      ? {
          learner: { contains: safeLearner, mode: 'insensitive' }
        }
      : {}),
    ...(safeDifficulty
      ? {
          difficulty: { equals: safeDifficulty, mode: 'insensitive' }
        }
      : {}),
    ...(safeLevel
      ? {
          level: { equals: safeLevel, mode: 'insensitive' }
        }
      : {})
  };

  const where = {
    ...scopedFilterWhere,
    ...(safeTopic
      ? {
          topic: { equals: safeTopic, mode: 'insensitive' }
        }
      : {})
  };

  const totalItems = await prisma.quiz.count({ where });
  const totalPages = Math.max(1, Math.ceil(totalItems / safePageSize));
  const effectivePage = Math.min(safePage, totalPages);

  const [items, allTopicsRows] = await Promise.all([
    prisma.quiz.findMany({
      where,
      include: {
        questions: {
          select: { id: true }
        }
      },
      orderBy: [{ updatedAt: 'desc' }, { createdAt: 'desc' }],
      skip: (effectivePage - 1) * safePageSize,
      take: safePageSize
    }),
    prisma.quiz.findMany({
      where: scopedFilterWhere,
      select: { topic: true, category: true, learner: true, difficulty: true, level: true }
    })
  ]);

  const distinctTopics = Array.from(
    new Set(
      allTopicsRows
        .map((row) => String(row.topic || '').trim())
        .filter(Boolean)
    )
  );
  const distinctCategories = Array.from(
    new Set(
      allTopicsRows
        .map((row) => normalizeTextField(row.category))
        .filter(Boolean)
    )
  );
  const distinctLearners = Array.from(
    new Set(
      allTopicsRows
        .map((row) => normalizeTextField(row.learner))
        .filter(Boolean)
    )
  );
  const distinctDifficulties = Array.from(
    new Set(
      allTopicsRows
        .map((row) => normalizeTextField(row.difficulty))
        .filter(Boolean)
    )
  );
  const distinctLevels = Array.from(
    new Set(
      allTopicsRows
        .map((row) => normalizeTextField(row.level))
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
      topics: distinctTopics,
      difficulties: distinctDifficulties,
      levels: distinctLevels,
      categories: distinctCategories,
      learners: distinctLearners
    },
    pagination: {
      page: effectivePage,
      pageSize: safePageSize,
      totalItems,
      totalPages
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

  const questions = (quizResult.quiz.questions || []).map((question, index) =>
    mapQuizQuestionForStudent(quizResult.quiz, question, index)
  );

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
      quiz_title: quizResult.quiz.title,
      learner: normalizeTextField(quizResult.quiz.learner),
      category: normalizeTextField(quizResult.quiz.category),
      topic: quizResult.quiz.topic,
      difficulty: normalizeTextField(quizResult.quiz.difficulty),
      level: normalizeTextField(quizResult.quiz.level),
      prompt: question.question,
      question: question.question,
      selectedOptionId: selectedOptionId || null,
      correctOptionId,
      correct_answer: correctOptionId,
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
