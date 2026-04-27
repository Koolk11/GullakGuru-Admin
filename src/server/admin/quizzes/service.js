import { prisma } from '../../../lib/prisma';
import { randomUUID } from 'crypto';

export const QUIZ_CSV_COLUMNS = [
  'quiz_title',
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

const CSV_TEMPLATE_ROWS = [
  '"Fractions Quick Check","Fractions","Easy","Middle School","What is 1/2 + 1/4?","1/4","2/3","3/4","1","C","1/2 + 1/4 = 3/4"',
  '"Fractions Quick Check","Fractions","Easy","Middle School","What fraction is shaded if 2 out of 5 parts are colored?","2/5","3/5","1/5","5/2","A","2 out of 5 parts means 2/5."',
  '"Fractions Quick Check","Fractions","Easy","Middle School","Which fraction is equal to 1/2?","2/4","3/4","4/5","5/6","A","2/4 reduces to 1/2."',
  '"Fractions Quick Check","Fractions","Easy","Middle School","What is 3/4 - 1/4?","1/4","1/2","2/3","3/4","B","3/4 minus 1/4 equals 2/4, which is 1/2."',
  '"Fractions Quick Check","Fractions","Easy","Middle School","What is 1/3 + 1/3?","1/3","1/2","2/3","3/3","C","Add same denominators: 1/3 + 1/3 = 2/3."'
];

const formatDate = (value) => (value instanceof Date ? value.toISOString().slice(0, 10) : '');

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

const normalizeDifficulty = (value) => {
  const safe = String(value || '').trim().toLowerCase();
  if (safe === 'easy') return { enum: 'EASY', label: 'Easy' };
  if (safe === 'medium') return { enum: 'MEDIUM', label: 'Medium' };
  if (safe === 'hard') return { enum: 'HARD', label: 'Hard' };
  return null;
};

const normalizeLevel = (value) => {
  const safe = String(value || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
  if (safe === 'elementary') return { enum: 'ELEMENTARY', label: 'Elementary' };
  if (safe === 'middle school') return { enum: 'MIDDLE_SCHOOL', label: 'Middle School' };
  if (safe === 'high school') return { enum: 'HIGH_SCHOOL', label: 'High School' };
  return null;
};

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

const sanitizeCorrectAnswer = (answer, options) => {
  const safeAnswer = String(answer || '').trim();
  const upperAnswer = safeAnswer.toUpperCase();
  if (['A', 'B', 'C', 'D'].includes(upperAnswer)) return upperAnswer;

  const matchedOption = options.find((option) => option.text.toLowerCase() === safeAnswer.toLowerCase());
  return matchedOption?.id || '';
};

const buildImportKey = ({ quizTitle, topic, difficultyEnum, levelEnum }) =>
  `${quizTitle}::${topic}::${difficultyEnum}::${levelEnum}`.toLowerCase().replace(/\s+/g, ' ').trim();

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
      accumulator[key] = String(cells[cellIndex] || '').trim();
      return accumulator;
    }, {});

    const missing = QUIZ_CSV_COLUMNS.filter((column) => !rowData[column]);
    if (missing.length) {
      csvErrors.push(`Row ${lineNumber}: missing values for ${missing.join(', ')}.`);
      return;
    }

    const quizTitle = rowData.quiz_title;
    const topic = rowData.topic;

    const difficulty = normalizeDifficulty(rowData.difficulty);
    if (!difficulty) {
      csvErrors.push(`Row ${lineNumber}: difficulty must be Easy, Medium, or Hard.`);
      return;
    }

    const level = normalizeLevel(rowData.level);
    if (!level) {
      csvErrors.push(`Row ${lineNumber}: level must be Elementary, Middle School, or High School.`);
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
      quizTitle,
      topic,
      difficultyEnum: difficulty.enum,
      levelEnum: level.enum
    });

    if (!grouped.has(importKey)) {
      grouped.set(importKey, {
        importKey,
        title: quizTitle,
        topic,
        difficultyEnum: difficulty.enum,
        levelEnum: level.enum,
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

  const groupedQuizzes = Array.from(grouped.values());
  const invalidQuestionCountErrors = groupedQuizzes
    .filter((quizGroup) => quizGroup.questions.length > 5)
    .map(
      (quizGroup) =>
        `Quiz "${quizGroup.title}" (${quizGroup.topic}, ${normalizeDifficultyLabel(quizGroup.difficultyEnum)}, ${normalizeLevelLabel(quizGroup.levelEnum)}) can contain maximum 5 questions, found ${quizGroup.questions.length}.`
    );

  if (invalidQuestionCountErrors.length) {
    return { ok: false, csvErrors: invalidQuestionCountErrors };
  }

  return {
    ok: true,
    groupedQuizzes
  };
};

const mapQuiz = (quiz) => ({
  id: quiz.id,
  title: quiz.title,
  topic: quiz.topic,
  difficultyLevel: normalizeDifficultyLabel(quiz.difficulty),
  level: normalizeLevelLabel(quiz.level),
  description: quiz.description || '',
  createdAt: formatDate(quiz.createdAt),
  updatedAt: formatDate(quiz.updatedAt),
  questions: (quiz.questions || []).map((question) => ({
    id: question.id,
    title: question.question,
    topic: quiz.topic,
    difficultyLevel: normalizeDifficultyLabel(quiz.difficulty),
    level: normalizeLevelLabel(quiz.level),
    explanation: question.explanation,
    options: [
      { id: 'A', text: question.optionA },
      { id: 'B', text: question.optionB },
      { id: 'C', text: question.optionC },
      { id: 'D', text: question.optionD }
    ],
    correctOptionId: question.correctOptionId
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

  await prisma.$transaction(async (tx) => {
    for (const quizDraft of validated.groupedQuizzes) {
      const createdQuiz = await tx.quiz.create({
        data: {
          // Keep the template/grouping key but scope it to this upload
          // so each upload creates a brand-new quiz record.
          importKey: buildUploadScopedImportKey(quizDraft.importKey),
          title: quizDraft.title,
          topic: quizDraft.topic,
          difficulty: quizDraft.difficultyEnum,
          level: quizDraft.levelEnum,
          description: quizDraft.description
        }
      });

      if (quizDraft.questions.length) {
        await tx.quizQuestion.createMany({
          data: quizDraft.questions.map((question, index) => ({
            quizId: createdQuiz.id,
            question: question.question,
            optionA: question.optionA,
            optionB: question.optionB,
            optionC: question.optionC,
            optionD: question.optionD,
            correctOptionId: question.correctOptionId,
            explanation: question.explanation,
            order: index + 1
          }))
        });
      }

      importedQuizCount += 1;
      importedQuestionCount += quizDraft.questions.length;
    }
  });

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

export const getQuizCsvTemplateContent = () => `${QUIZ_CSV_COLUMNS.join(',')}\n${CSV_TEMPLATE_ROWS.join('\n')}\n`;
