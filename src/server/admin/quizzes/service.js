import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { prisma } from '../../../lib/prisma';

export const QUIZ_CSV_COLUMNS = [
  'quiz_title',
  'learner',
  'category',
  'topic',
  'difficulty',
  'level',
  'question',
  'option_a',
  'option_b',
  'option_c',
  'option_d',
  'correct_answer',
  'explanation'
];

const QUIZ_TEMPLATE_FILE = join(
  process.cwd(),
  'src/data/gullakguru_all_12_topics_quizzes_balanced_options.csv'
);

const ALLOWED_DIFFICULTIES = new Set(['Easy', 'Medium', 'Hard']);
const ALLOWED_LEVELS = new Set(['Easy', 'Guided', 'Expert', 'Elementary', 'Middle', 'High']);
const ALLOWED_LEARNERS = new Set(['Student', 'Senior']);
const ALLOWED_CATEGORIES = new Set(['AI', 'Finance']);
const QUIZ_IMPORT_TRANSACTION_OPTIONS = {
  maxWait: 20_000,
  timeout: 120_000
};

const parseCsv = (rawText) => {
  const rows = [];
  let currentCell = '';
  let currentRow = [];
  let inQuotes = false;

  for (let index = 0; index < rawText.length; index += 1) {
    const character = rawText[index];
    const nextCharacter = rawText[index + 1];

    if (character === '"') {
      if (inQuotes && nextCharacter === '"') {
        currentCell += '"';
        index += 1;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }

    if (character === ',' && !inQuotes) {
      currentRow.push(currentCell.trim());
      currentCell = '';
      continue;
    }

    if ((character === '\n' || character === '\r') && !inQuotes) {
      if (character === '\r' && nextCharacter === '\n') {
        index += 1;
      }

      currentRow.push(currentCell.trim());
      if (currentRow.some((value) => value.length > 0)) {
        rows.push(currentRow);
      }
      currentRow = [];
      currentCell = '';
      continue;
    }

    currentCell += character;
  }

  currentRow.push(currentCell.trim());
  if (currentRow.some((value) => value.length > 0)) {
    rows.push(currentRow);
  }

  return rows;
};

const normalizeText = (value) => String(value || '').trim();

const normalizeDifficulty = (value) => {
  const safe = normalizeText(value);
  return ALLOWED_DIFFICULTIES.has(safe) ? safe : null;
};

const normalizeLevel = (value) => {
  const safe = normalizeText(value);
  return ALLOWED_LEVELS.has(safe) ? safe : null;
};

const normalizeLearner = (value) => {
  const safe = normalizeText(value);
  return ALLOWED_LEARNERS.has(safe) ? safe : null;
};

const normalizeCategory = (value) => {
  const safe = normalizeText(value);
  return ALLOWED_CATEGORIES.has(safe) ? safe : null;
};

const sanitizeCorrectAnswer = (answer, options) => {
  const safeAnswer = normalizeText(answer);
  const upperAnswer = safeAnswer.toUpperCase();
  if (['A', 'B', 'C', 'D'].includes(upperAnswer)) return upperAnswer;

  const matchedOption = options.find((option) => option.text.toLowerCase() === safeAnswer.toLowerCase());
  return matchedOption?.id || '';
};

const buildImportKey = ({ quizTitle, learner, category, topic, difficulty, level }) =>
  `${quizTitle}::${learner}::${category}::${topic}::${difficulty}::${level}`
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();

const buildUploadScopedImportKey = (baseKey) => `${baseKey}::${Date.now()}::${randomUUID()}`;

const validateAndGroupRows = (rawText) => {
  const rows = parseCsv(String(rawText || ''));
  if (rows.length < 2) {
    return {
      ok: false,
      csvErrors: ['CSV should include a header row plus at least one question row.']
    };
  }

  const header = rows[0].map((column) => String(column || '').toLowerCase().trim());
  const isHeaderValid =
    header.length === QUIZ_CSV_COLUMNS.length &&
    QUIZ_CSV_COLUMNS.every((columnName, index) => columnName === header[index]);

  if (!isHeaderValid) {
    return {
      ok: false,
      csvErrors: [`Header mismatch. Expected: ${QUIZ_CSV_COLUMNS.join(', ')}`]
    };
  }

  const csvErrors = [];
  const grouped = new Map();

  rows.slice(1).forEach((cells, rowIndex) => {
    const lineNumber = rowIndex + 2;
    if (cells.length !== QUIZ_CSV_COLUMNS.length) {
      csvErrors.push(`Row ${lineNumber}: expected ${QUIZ_CSV_COLUMNS.length} columns but received ${cells.length}.`);
      return;
    }

    const rowData = QUIZ_CSV_COLUMNS.reduce((accumulator, key, cellIndex) => {
      accumulator[key] = normalizeText(cells[cellIndex]);
      return accumulator;
    }, {});

    const missing = QUIZ_CSV_COLUMNS.filter((column) => !rowData[column]);
    if (missing.length) {
      csvErrors.push(`Row ${lineNumber}: missing values for ${missing.join(', ')}.`);
      return;
    }

    const learner = normalizeLearner(rowData.learner);
    if (!learner) {
      csvErrors.push(`Row ${lineNumber}: learner must be Student or Senior.`);
      return;
    }

    const category = normalizeCategory(rowData.category);
    if (!category) {
      csvErrors.push(`Row ${lineNumber}: category must be AI or Finance.`);
      return;
    }

    const difficulty = normalizeDifficulty(rowData.difficulty);
    if (!difficulty) {
      csvErrors.push(`Row ${lineNumber}: difficulty must be Easy, Medium, or Hard.`);
      return;
    }

    const level = normalizeLevel(rowData.level);
    if (!level) {
      csvErrors.push(`Row ${lineNumber}: level must be Easy, Guided, Expert, Elementary, Middle, or High.`);
      return;
    }

    const options = [
      { id: 'A', text: rowData.option_a },
      { id: 'B', text: rowData.option_b },
      { id: 'C', text: rowData.option_c },
      { id: 'D', text: rowData.option_d }
    ];
    const correctOptionId = sanitizeCorrectAnswer(rowData.correct_answer, options);
    if (!correctOptionId) {
      csvErrors.push(`Row ${lineNumber}: correct_answer must be A/B/C/D or exactly match one option text.`);
      return;
    }

    const importKey = buildImportKey({
      quizTitle: rowData.quiz_title,
      learner,
      category,
      topic: rowData.topic,
      difficulty,
      level
    });

    if (!grouped.has(importKey)) {
      grouped.set(importKey, {
        importKey,
        title: rowData.quiz_title,
        learner,
        category,
        topic: rowData.topic,
        difficulty,
        level,
        description: `Bulk imported on ${new Date().toISOString().slice(0, 10)}.`,
        questions: []
      });
    }

    grouped.get(importKey).questions.push({
      question: rowData.question,
      optionA: rowData.option_a,
      optionB: rowData.option_b,
      optionC: rowData.option_c,
      optionD: rowData.option_d,
      correctOptionId,
      explanation: rowData.explanation
    });
  });

  if (csvErrors.length) {
    return { ok: false, csvErrors };
  }

  return {
    ok: true,
    groupedQuizzes: Array.from(grouped.values())
  };
};

const mapQuiz = (quiz) => ({
  id: quiz.id,
  title: quiz.title,
  quiz_title: quiz.title,
  learner: quiz.learner || '',
  category: quiz.category || '',
  topic: quiz.topic,
  difficulty: normalizeText(quiz.difficulty),
  difficultyLevel: normalizeText(quiz.difficulty),
  level: normalizeText(quiz.level),
  description: quiz.description || '',
  createdAt: quiz.createdAt instanceof Date ? quiz.createdAt.toISOString().slice(0, 10) : '',
  updatedAt: quiz.updatedAt instanceof Date ? quiz.updatedAt.toISOString().slice(0, 10) : '',
  questions: (quiz.questions || []).map((question) => ({
    id: question.id,
    title: question.question,
    question: question.question,
    topic: quiz.topic,
    learner: quiz.learner || '',
    category: quiz.category || '',
    difficulty: normalizeText(quiz.difficulty),
    difficultyLevel: normalizeText(quiz.difficulty),
    level: normalizeText(quiz.level),
    explanation: question.explanation,
    correct_answer: question.correctOptionId,
    options: [
      { id: 'A', text: question.optionA, option_a: question.optionA },
      { id: 'B', text: question.optionB, option_b: question.optionB },
      { id: 'C', text: question.optionC, option_c: question.optionC },
      { id: 'D', text: question.optionD, option_d: question.optionD }
    ],
    correctOptionId: question.correctOptionId,
    option_a: question.optionA,
    option_b: question.optionB,
    option_c: question.optionC,
    option_d: question.optionD
  }))
});

export const listQuizzesForAdmin = async () => {
  const quizzes = await prisma.quiz.findMany({
    include: {
      questions: {
        orderBy: [{ order: 'asc' }, { createdAt: 'asc' }]
      }
    },
    orderBy: [{ updatedAt: 'desc' }, { createdAt: 'desc' }]
  });

  return {
    ok: true,
    items: quizzes.map(mapQuiz)
  };
};

export const importQuizzesFromCsvForAdmin = async ({ csvText }) => {
  const validated = validateAndGroupRows(csvText);
  if (!validated.ok) {
    return {
      ok: false,
      status: 400,
      error: 'CSV validation failed. Please fix the highlighted rows.',
      csvErrors: validated.csvErrors
    };
  }

  let importedQuizCount = 0;
  let importedQuestionCount = 0;

  await prisma.$transaction(
    async (tx) => {
      const createdQuizzes = [];

      for (const quizDraft of validated.groupedQuizzes) {
        const createdQuiz = await tx.quiz.create({
          data: {
            importKey: buildUploadScopedImportKey(quizDraft.importKey),
            title: quizDraft.title,
            learner: quizDraft.learner,
            category: quizDraft.category,
            topic: quizDraft.topic,
            difficulty: quizDraft.difficulty,
            level: quizDraft.level,
            description: quizDraft.description
          }
        });

        createdQuizzes.push({ id: createdQuiz.id, questions: quizDraft.questions });
        importedQuizCount += 1;
        importedQuestionCount += quizDraft.questions.length;
      }

      const questionRows = createdQuizzes.flatMap((quiz) =>
        quiz.questions.map((question, index) => ({
          quizId: quiz.id,
          question: question.question,
          optionA: question.optionA,
          optionB: question.optionB,
          optionC: question.optionC,
          optionD: question.optionD,
          correctOptionId: question.correctOptionId,
          explanation: question.explanation,
          order: index + 1
        }))
      );

      if (questionRows.length) {
        await tx.quizQuestion.createMany({ data: questionRows });
      }
    },
    QUIZ_IMPORT_TRANSACTION_OPTIONS
  );

  return {
    ok: true,
    message: `Imported ${importedQuizCount} quiz(es) and ${importedQuestionCount} question(s) successfully.`,
    stats: {
      quizzesImported: importedQuizCount,
      questionsImported: importedQuestionCount
    }
  };
};

export const deleteQuizForAdmin = async ({ quizId }) => {
  const safeQuizId = String(quizId || '').trim();
  if (!safeQuizId) {
    return { ok: false, status: 400, error: 'Invalid quiz id.' };
  }

  try {
    await prisma.quiz.delete({
      where: { id: safeQuizId }
    });
    return {
      ok: true,
      message: 'Quiz deleted successfully.'
    };
  } catch (error) {
    if (error?.code === 'P2025') {
      return { ok: false, status: 404, error: 'Quiz not found.' };
    }
    throw error;
  }
};

export const getQuizCsvTemplateContent = async () => readFile(QUIZ_TEMPLATE_FILE, 'utf8');
