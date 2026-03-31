import { useEffect, useMemo, useState } from 'react';
import { Badge, Button, Card, EmptyState, Modal, PageHeader, Pagination } from '../../components/ui';
import { quizzesData } from '../../data';

const PAGE_SIZE = 4;
const csvSchemaColumns = [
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
const csvTemplateContent = [
  csvSchemaColumns.join(','),
  '"Fractions Quick Check","Fractions","Easy","Middle School","What is 1/2 + 1/4?","1/4","2/3","3/4","1","C","1/2 + 1/4 = 3/4"',
  '"Fractions Quick Check","Fractions","Easy","Middle School","What fraction is shaded if 2 out of 5 parts are colored?","2/5","3/5","1/5","5/2","A","2 out of 5 parts means 2/5."'
].join('\n');

const formatDate = () => new Date().toISOString().slice(0, 10);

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
  const mapping = {
    easy: 'Easy',
    medium: 'Medium',
    hard: 'Hard'
  };
  return mapping[value.toLowerCase()] || '';
};

const normalizeLevel = (value) => {
  const normalized = value.toLowerCase().replace(/\s+/g, ' ').trim();
  const mapping = {
    elementary: 'Elementary',
    'middle school': 'Middle School',
    'high school': 'High School'
  };
  return mapping[normalized] || '';
};

const sanitizeCorrectAnswer = (answer, options) => {
  const upperAnswer = answer.toUpperCase();
  if (['A', 'B', 'C', 'D'].includes(upperAnswer)) return upperAnswer;

  const matchedOption = options.find((option) => option.text.toLowerCase() === answer.toLowerCase());
  return matchedOption?.id || '';
};

const createIdAllocator = (existingItems, prefix) => {
  const nextFromExisting = existingItems.reduce((maxValue, item) => {
    const match = String(item.id).match(/\d+$/);
    if (!match) return maxValue;
    return Math.max(maxValue, Number(match[0]));
  }, 0);

  let cursor = nextFromExisting + 1;

  return () => {
    const id = `${prefix}${String(cursor).padStart(3, '0')}`;
    cursor += 1;
    return id;
  };
};

function QuizzesPage() {
  const [quizzes, setQuizzes] = useState(quizzesData);
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);
  const [quizToDelete, setQuizToDelete] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedCsvName, setSelectedCsvName] = useState('');
  const [importedQuizDrafts, setImportedQuizDrafts] = useState([]);
  const [csvErrors, setCsvErrors] = useState([]);
  const [csvSuccessMessage, setCsvSuccessMessage] = useState('');

  const totalPages = Math.max(1, Math.ceil(quizzes.length / PAGE_SIZE));
  const paginatedQuizzes = useMemo(() => {
    const startIndex = (currentPage - 1) * PAGE_SIZE;
    return quizzes.slice(startIndex, startIndex + PAGE_SIZE);
  }, [currentPage, quizzes]);

  useEffect(() => {
    setCurrentPage((prev) => Math.min(prev, totalPages));
  }, [totalPages]);

  const resetImportState = () => {
    setSelectedCsvName('');
    setImportedQuizDrafts([]);
    setCsvErrors([]);
    setCsvSuccessMessage('');
  };

  const parseCsvFile = async (event) => {
    const file = event.target.files?.[0];
    setCsvSuccessMessage('');

    if (!file) {
      resetImportState();
      return;
    }

    setSelectedCsvName(file.name);
    const fileText = await file.text();
    const parsedRows = parseCsv(fileText);
    const nextErrors = [];

    if (parsedRows.length < 2) {
      setImportedQuizDrafts([]);
      setCsvErrors(['CSV should include a header row plus at least one question row.']);
      return;
    }

    const header = parsedRows[0].map((column) => column.toLowerCase());
    const isHeaderValid =
      header.length === csvSchemaColumns.length &&
      csvSchemaColumns.every((columnName, index) => columnName === header[index]);

    if (!isHeaderValid) {
      setImportedQuizDrafts([]);
      setCsvErrors([
        `Header mismatch. Expected: ${csvSchemaColumns.join(', ')}`
      ]);
      return;
    }

    const groupedByQuiz = new Map();

    parsedRows.slice(1).forEach((cells, rowIndex) => {
      const lineNumber = rowIndex + 2;
      if (cells.length !== csvSchemaColumns.length) {
        nextErrors.push(`Row ${lineNumber}: expected ${csvSchemaColumns.length} columns but received ${cells.length}.`);
        return;
      }

      const rowData = csvSchemaColumns.reduce((accumulator, key, cellIndex) => {
        accumulator[key] = cells[cellIndex].trim();
        return accumulator;
      }, {});

      const missingColumns = csvSchemaColumns.filter((column) => !rowData[column]);
      if (missingColumns.length) {
        nextErrors.push(`Row ${lineNumber}: missing values for ${missingColumns.join(', ')}.`);
        return;
      }

      const normalizedDifficulty = normalizeDifficulty(rowData.difficulty);
      if (!normalizedDifficulty) {
        nextErrors.push(`Row ${lineNumber}: difficulty must be Easy, Medium, or Hard.`);
        return;
      }

      const normalizedLevel = normalizeLevel(rowData.level);
      if (!normalizedLevel) {
        nextErrors.push(`Row ${lineNumber}: level must be Elementary, Middle School, or High School.`);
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
        nextErrors.push(`Row ${lineNumber}: correct_answer must be A/B/C/D or exactly match one option text.`);
        return;
      }

      const nextQuestion = {
        title: rowData.question,
        topic: rowData.topic,
        difficultyLevel: normalizedDifficulty,
        level: normalizedLevel,
        explanation: rowData.explanation,
        options,
        correctOptionId
      };

      const quizTitle = rowData.quiz_title;
      if (!groupedByQuiz.has(quizTitle)) {
        groupedByQuiz.set(quizTitle, {
          title: quizTitle,
          description: `Bulk imported on ${formatDate()}.`,
          questions: []
        });
      }

      groupedByQuiz.get(quizTitle).questions.push(nextQuestion);
    });

    if (nextErrors.length) {
      setImportedQuizDrafts([]);
      setCsvErrors(nextErrors);
      return;
    }

    setImportedQuizDrafts(Array.from(groupedByQuiz.values()));
    setCsvErrors([]);
  };

  const confirmDelete = () => {
    if (!quizToDelete) return;

    setQuizzes((prev) => prev.filter((quiz) => quiz.id !== quizToDelete.id));
    setQuizToDelete(null);
  };

  const downloadTemplate = () => {
    const blob = new Blob([csvTemplateContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'quiz-upload-template.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const importCsvToQuizzes = () => {
    if (!importedQuizDrafts.length) return;

    const allExistingQuestions = quizzes.flatMap((quiz) => quiz.questions || []);
    const nextQuizId = createIdAllocator(quizzes, 'QUIZ-');
    const nextQuestionId = createIdAllocator(allExistingQuestions, 'QQ-');

    const readyToInsert = importedQuizDrafts.map((draftQuiz) => ({
      id: nextQuizId(),
      title: draftQuiz.title,
      description: draftQuiz.description,
      createdAt: formatDate(),
      questions: draftQuiz.questions.map((draftQuestion) => ({
        ...draftQuestion,
        id: nextQuestionId()
      }))
    }));

    setQuizzes((prev) => [...readyToInsert, ...prev]);
    setCurrentPage(1);
    setCsvSuccessMessage(`Imported ${readyToInsert.length} quiz(es) from ${selectedCsvName}.`);
    setImportedQuizDrafts([]);
    setSelectedCsvName('');
    setCsvErrors([]);
  };

  return (
    <div>
      <PageHeader
        title="Quizzes Management"
        subtitle="Bulk upload quizzes with a fixed CSV schema for faster and scalable question management."
        actionLabel="Bulk Upload CSV"
        onAction={() => {
          resetImportState();
          setIsBulkModalOpen(true);
        }}
      />

      {!quizzes.length ? (
        <EmptyState
          title="No quizzes available"
          description="Upload your first quiz CSV to quickly add topic-wise question sets."
          actionLabel="Bulk Upload CSV"
          onAction={() => {
            resetImportState();
            setIsBulkModalOpen(true);
          }}
        />
      ) : (
        <>
          <div className="grid gap-4 xl:grid-cols-2">
            {paginatedQuizzes.map((quiz) => (
              <Card
                key={quiz.id}
                title={quiz.title}
                subtitle={quiz.description}
                action={
                  <button
                    type="button"
                    onClick={() => setQuizToDelete(quiz)}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-red-200 bg-red-50 text-red-600 transition hover:bg-red-100"
                    title="Delete quiz"
                    aria-label={`Delete ${quiz.title}`}
                  >
                    <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
                      <path d="M9 3h6l1 2h4v2H4V5h4l1-2zm-2 6h2v9H7V9zm4 0h2v9h-2V9zm4 0h2v9h-2V9z" />
                    </svg>
                  </button>
                }
              >
                <div className="space-y-3">
                  {quiz.questions.map((question, questionIndex) => (
                    <div key={question.id || questionIndex} className="rounded-xl border border-slate-200 bg-surface-muted p-3">
                      <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">
                        Question {questionIndex + 1}
                      </p>
                      <p className="mt-1 text-sm font-medium text-ink-900">{question.title}</p>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        {question.topic && <Badge tone="neutral">{question.topic}</Badge>}
                        {question.difficultyLevel && <Badge tone="warning">{question.difficultyLevel}</Badge>}
                        {question.level && <Badge tone="brand">{question.level}</Badge>}
                      </div>

                      <div className="mt-2 grid gap-2">
                        {question.options.map((option) => (
                          <div key={option.id} className="flex items-center justify-between rounded-lg bg-white px-3 py-2 text-sm">
                            <span>{option.id}. {option.text}</span>
                            {question.correctOptionId === option.id && <Badge tone="success">Correct</Badge>}
                          </div>
                        ))}
                      </div>
                      {question.explanation && (
                        <p className="mt-2 rounded-lg bg-white px-3 py-2 text-xs text-ink-600">
                          Explanation: {question.explanation}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </Card>
            ))}
          </div>
          <Pagination
            totalItems={quizzes.length}
            pageSize={PAGE_SIZE}
            currentPage={currentPage}
            onPageChange={setCurrentPage}
          />
        </>
      )}

      <Modal
        open={isBulkModalOpen}
        title="Bulk Upload Quizzes (CSV)"
        onClose={() => {
          setIsBulkModalOpen(false);
          resetImportState();
        }}
        className="max-w-3xl"
      >
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-surface-muted p-4">
            <p className="text-sm font-semibold text-ink-900">Required CSV columns (fixed order)</p>
            <p className="mt-1 text-xs text-ink-600">{csvSchemaColumns.join(', ')}</p>
            <p className="mt-2 text-xs text-ink-500">
              `correct_answer` accepts A/B/C/D or exact option text. `difficulty` must be Easy/Medium/Hard, and `level`
              must be Elementary/Middle School/High School.
            </p>
            <Button type="button" variant="outline" size="sm" className="mt-3" onClick={downloadTemplate}>
              Download CSV Template
            </Button>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-ink-700">Upload CSV file</label>
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={parseCsvFile}
              className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-ink-700 file:mr-3 file:rounded-md file:border-0 file:bg-brand-100 file:px-3 file:py-2 file:text-sm file:font-semibold file:text-brand-800 hover:file:bg-brand-200"
            />
            {selectedCsvName && <p className="mt-2 text-xs text-ink-500">Selected: {selectedCsvName}</p>}
          </div>

          {csvErrors.length > 0 && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3">
              <p className="text-sm font-semibold text-red-700">CSV validation errors</p>
              <ul className="mt-2 space-y-1 text-xs text-red-700">
                {csvErrors.slice(0, 10).map((error) => (
                  <li key={error}>- {error}</li>
                ))}
              </ul>
              {csvErrors.length > 10 && (
                <p className="mt-2 text-xs text-red-600">Showing first 10 errors out of {csvErrors.length}.</p>
              )}
            </div>
          )}

          {importedQuizDrafts.length > 0 && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
              Ready to import {importedQuizDrafts.length} quiz(es) and{' '}
              {importedQuizDrafts.reduce((count, quiz) => count + quiz.questions.length, 0)} question(s).
            </div>
          )}

          {csvSuccessMessage && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
              {csvSuccessMessage}
            </div>
          )}

          <div className="flex justify-end gap-2 border-t border-slate-200 pt-3">
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setIsBulkModalOpen(false);
                resetImportState();
              }}
            >
              Cancel
            </Button>
            <Button type="button" onClick={importCsvToQuizzes} disabled={!importedQuizDrafts.length}>
              Import Quizzes
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        open={Boolean(quizToDelete)}
        title="Delete Quiz"
        onClose={() => setQuizToDelete(null)}
        className="max-w-md"
      >
        <p className="text-sm text-ink-600">
          Delete <span className="font-semibold text-ink-900">{quizToDelete?.title}</span>? This quiz and all question mappings will be removed.
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={() => setQuizToDelete(null)}>
            Cancel
          </Button>
          <Button type="button" variant="danger" onClick={confirmDelete}>
            Delete Quiz
          </Button>
        </div>
      </Modal>
    </div>
  );
}

export default QuizzesPage;
