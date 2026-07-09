'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { Badge, Button, Card, EmptyState, Modal, PageHeader, PageLoader, Pagination } from '../../components/ui';
import {
  deleteAdminQuiz,
  downloadAdminQuizCsvTemplate,
  fetchAdminQuizzes,
  importAdminQuizzesCsv
} from '../../services/quizzesApi';

const PAGE_SIZE = 4;
const csvSchemaColumns = [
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

function QuizzesPage() {
  const [quizzes, setQuizzes] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);
  const [quizToDelete, setQuizToDelete] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);

  const [selectedCsvFile, setSelectedCsvFile] = useState(null);
  const [selectedCsvName, setSelectedCsvName] = useState('');
  const [csvErrors, setCsvErrors] = useState([]);
  const [csvSuccessMessage, setCsvSuccessMessage] = useState('');
  const [isImporting, setIsImporting] = useState(false);
  const [isDeletingQuiz, setIsDeletingQuiz] = useState(false);
  const [isDownloadingTemplate, setIsDownloadingTemplate] = useState(false);

  const totalPages = Math.max(1, Math.ceil(quizzes.length / PAGE_SIZE));
  const paginatedQuizzes = useMemo(() => {
    const startIndex = (currentPage - 1) * PAGE_SIZE;
    return quizzes.slice(startIndex, startIndex + PAGE_SIZE);
  }, [currentPage, quizzes]);

  const formatMeta = (value) => String(value || '').trim();

  useEffect(() => {
    setCurrentPage((prev) => Math.min(prev, totalPages));
  }, [totalPages]);

  const loadQuizzes = useCallback(async ({ withLoader = true } = {}) => {
    if (withLoader) setIsLoading(true);
    setLoadError('');

    try {
      const result = await fetchAdminQuizzes();
      setQuizzes(Array.isArray(result.items) ? result.items : []);
    } catch (error) {
      setQuizzes([]);
      setLoadError(error.message || 'Unable to load quizzes.');
    } finally {
      if (withLoader) setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadQuizzes({ withLoader: true });
  }, [loadQuizzes]);

  const resetImportState = () => {
    setSelectedCsvFile(null);
    setSelectedCsvName('');
    setCsvErrors([]);
    setCsvSuccessMessage('');
  };

  const handleCsvFileChange = (event) => {
    const file = event.target.files?.[0] || null;
    setCsvSuccessMessage('');
    setCsvErrors([]);

    if (!file) {
      setSelectedCsvFile(null);
      setSelectedCsvName('');
      return;
    }

    setSelectedCsvFile(file);
    setSelectedCsvName(file.name || '');
  };

  const confirmDelete = async () => {
    if (!quizToDelete?.id || isDeletingQuiz) return;

    setIsDeletingQuiz(true);
    try {
      const result = await deleteAdminQuiz({ quizId: quizToDelete.id });
      toast.success(result.message || 'Quiz deleted successfully.');
      setQuizToDelete(null);
      await loadQuizzes({ withLoader: false });
    } catch (error) {
      toast.error(error.message || 'Unable to delete quiz.');
    } finally {
      setIsDeletingQuiz(false);
    }
  };

  const handleDownloadTemplate = async () => {
    if (isDownloadingTemplate) return;

    setIsDownloadingTemplate(true);
    try {
      await downloadAdminQuizCsvTemplate();
      toast.success('Template downloaded successfully.');
    } catch (error) {
      toast.error(error.message || 'Unable to download template.');
    } finally {
      setIsDownloadingTemplate(false);
    }
  };

  const handleImportCsv = async () => {
    if (!selectedCsvFile || isImporting) return;

    setIsImporting(true);
    setCsvErrors([]);
    setCsvSuccessMessage('');

    try {
      const result = await importAdminQuizzesCsv({ file: selectedCsvFile });
      const successText = result.message || 'Quizzes imported successfully.';
      setCsvSuccessMessage(successText);
      toast.success(successText);
      resetImportState();
      setIsBulkModalOpen(false);
      setCurrentPage(1);
      await loadQuizzes({ withLoader: false });
    } catch (error) {
      const nextErrors = Array.isArray(error.csvErrors) ? error.csvErrors : [];
      setCsvErrors(nextErrors);
      toast.error(error.message || 'Unable to import quizzes.');
    } finally {
      setIsImporting(false);
    }
  };

  if (isLoading) {
    return <PageLoader label="Loading quizzes" />;
  }

  return (
    <div>
      <PageHeader
        title="Quizzes Management"
        subtitle="Bulk upload quizzes with a fixed CSV schema, including learner and category metadata. Each quiz upload group follows the CSV rows for that quiz title and can include as many questions as provided."
        actionLabel="Bulk Upload CSV"
        onAction={() => {
          resetImportState();
          setIsBulkModalOpen(true);
        }}
      />

      {loadError ? (
        <Card>
          <div className="space-y-2">
            <p className="text-sm font-semibold text-red-700">Failed to load quizzes</p>
            <p className="text-sm text-red-600">{loadError}</p>
            <Button type="button" variant="outline" size="sm" onClick={() => loadQuizzes({ withLoader: true })}>
              Retry
            </Button>
          </div>
        </Card>
      ) : !quizzes.length ? (
        <EmptyState
          title="No quizzes available"
          description="Upload your first quiz CSV to quickly add category-, learner-, and topic-wise question sets."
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
                  <div className="flex flex-wrap items-center gap-2">
                    {formatMeta(quiz.learner) ? <Badge tone="neutral">{quiz.learner}</Badge> : null}
                    {formatMeta(quiz.category) ? <Badge tone="brand">{quiz.category}</Badge> : null}
                    {formatMeta(quiz.topic) ? <Badge tone="warning">{quiz.topic}</Badge> : null}
                    {formatMeta(quiz.difficultyLevel) ? <Badge tone="success">{quiz.difficultyLevel}</Badge> : null}
                    {formatMeta(quiz.level) ? <Badge tone="neutral">{quiz.level}</Badge> : null}
                  </div>
                  {quiz.questions.map((question, questionIndex) => (
                    <div key={question.id || questionIndex} className="rounded-xl border border-slate-200 bg-surface-muted p-3">
                      <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">Question {questionIndex + 1}</p>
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
                        <p className="mt-2 rounded-lg bg-white px-3 py-2 text-xs text-ink-600">Explanation: {question.explanation}</p>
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
          if (isImporting) return;
          setIsBulkModalOpen(false);
          resetImportState();
        }}
        className="max-w-3xl"
      >
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-surface-muted p-4">
            <p className="text-sm font-semibold text-ink-900">Required CSV columns (fixed order)</p>
            <p className="mt-1 text-xs text-ink-600">{csvSchemaColumns.join(', ')}</p>
            <p className="mt-2 text-xs font-semibold text-amber-700">
              Each quiz (same `quiz_title` + `learner` + `category` + `topic` + `difficulty` + `level`) is grouped by its CSV rows and can contain any valid question count from the dataset.
            </p>
            <p className="mt-2 text-xs text-ink-500">
              `correct_answer` accepts A/B/C/D or exact option text. `learner` must be Student or Senior. `category`
              must be AI or Finance. `difficulty` must be Easy/Medium/Hard. `level` must match the CSV exactly, such as
              Easy, Guided, Expert, Elementary, Middle, or High.
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="mt-3 w-32 justify-center"
              onClick={handleDownloadTemplate}
              disabled={isDownloadingTemplate}
            >
              {isDownloadingTemplate ? 'Loading...' : 'Template'}
            </Button>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-ink-700">Upload CSV file</label>
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={handleCsvFileChange}
              disabled={isImporting}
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
                if (isImporting) return;
                setIsBulkModalOpen(false);
                resetImportState();
              }}
              disabled={isImporting}
            >
              Cancel
            </Button>
            <Button type="button" className="min-w-36 justify-center whitespace-nowrap" onClick={handleImportCsv} disabled={!selectedCsvFile || isImporting}>
              {isImporting ? 'Importing...' : 'Import Quizzes'}
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        open={Boolean(quizToDelete)}
        title="Delete Quiz"
        onClose={() => (isDeletingQuiz ? null : setQuizToDelete(null))}
        className="max-w-md"
      >
        <p className="text-sm text-ink-600">
          Delete <span className="font-semibold text-ink-900">{quizToDelete?.title}</span>? This quiz and all question mappings will be removed.
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={() => setQuizToDelete(null)} disabled={isDeletingQuiz}>
            Cancel
          </Button>
          <Button type="button" variant="danger" className="w-28 justify-center" onClick={confirmDelete} disabled={isDeletingQuiz}>
            {isDeletingQuiz ? 'Deleting...' : 'Delete Quiz'}
          </Button>
        </div>
      </Modal>
    </div>
  );
}

export default QuizzesPage;
