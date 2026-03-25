import { useEffect, useMemo, useState } from 'react';
import { Badge, Button, Card, EmptyState, Input, Modal, PageHeader, Pagination, Select, Textarea } from '../../components/ui';
import { quizzesData } from '../../data';

const optionIds = ['A', 'B', 'C', 'D', 'E'];
const PAGE_SIZE = 4;

const createDefaultQuestion = () => ({
  id: '',
  title: '',
  options: [
    { id: 'A', text: '' },
    { id: 'B', text: '' }
  ],
  correctOptionId: 'A'
});

const initialQuizForm = {
  title: '',
  description: '',
  questions: [createDefaultQuestion()]
};

function QuizzesPage() {
  const [quizzes, setQuizzes] = useState(quizzesData);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [quizToDelete, setQuizToDelete] = useState(null);
  const [form, setForm] = useState(initialQuizForm);
  const [currentPage, setCurrentPage] = useState(1);

  const totalPages = Math.max(1, Math.ceil(quizzes.length / PAGE_SIZE));
  const paginatedQuizzes = useMemo(() => {
    const startIndex = (currentPage - 1) * PAGE_SIZE;
    return quizzes.slice(startIndex, startIndex + PAGE_SIZE);
  }, [currentPage, quizzes]);

  useEffect(() => {
    setCurrentPage((prev) => Math.min(prev, totalPages));
  }, [totalPages]);

  const addQuestionBlock = () => {
    setForm((prev) => ({
      ...prev,
      questions: [...prev.questions, createDefaultQuestion()]
    }));
  };

  const removeQuestionBlock = (questionIndex) => {
    setForm((prev) => ({
      ...prev,
      questions: prev.questions.filter((_, idx) => idx !== questionIndex)
    }));
  };

  const updateQuestionTitle = (questionIndex, title) => {
    setForm((prev) => ({
      ...prev,
      questions: prev.questions.map((question, idx) =>
        idx === questionIndex ? { ...question, title } : question
      )
    }));
  };

  const addOption = (questionIndex) => {
    setForm((prev) => ({
      ...prev,
      questions: prev.questions.map((question, idx) => {
        if (idx !== questionIndex) return question;

        if (question.options.length >= optionIds.length) return question;

        const nextId = optionIds[question.options.length];

        return {
          ...question,
          options: [...question.options, { id: nextId, text: '' }]
        };
      })
    }));
  };

  const removeOption = (questionIndex, optionId) => {
    setForm((prev) => ({
      ...prev,
      questions: prev.questions.map((question, idx) => {
        if (idx !== questionIndex) return question;

        const nextOptions = question.options.filter((option) => option.id !== optionId);
        const nextCorrectOptionId =
          question.correctOptionId === optionId ? nextOptions[0]?.id || 'A' : question.correctOptionId;

        return {
          ...question,
          options: nextOptions,
          correctOptionId: nextCorrectOptionId
        };
      })
    }));
  };

  const updateOption = (questionIndex, optionId, text) => {
    setForm((prev) => ({
      ...prev,
      questions: prev.questions.map((question, idx) =>
        idx === questionIndex
          ? {
              ...question,
              options: question.options.map((option) =>
                option.id === optionId ? { ...option, text } : option
              )
            }
          : question
      )
    }));
  };

  const setCorrectOption = (questionIndex, optionId) => {
    setForm((prev) => ({
      ...prev,
      questions: prev.questions.map((question, idx) =>
        idx === questionIndex ? { ...question, correctOptionId: optionId } : question
      )
    }));
  };

  const addQuiz = (event) => {
    event.preventDefault();

    const newQuiz = {
      id: `QUIZ-${String(quizzes.length + 1).padStart(3, '0')}`,
      title: form.title,
      description: form.description,
      questions: form.questions.map((question, index) => ({
        ...question,
        id: `QQ-${String(index + 100).padStart(3, '0')}`
      })),
      createdAt: new Date().toISOString().slice(0, 10)
    };

    setQuizzes((prev) => [newQuiz, ...prev]);
    setCurrentPage(1);
    setForm(initialQuizForm);
    setIsModalOpen(false);
  };

  const confirmDelete = () => {
    if (!quizToDelete) return;

    setQuizzes((prev) => prev.filter((quiz) => quiz.id !== quizToDelete.id));
    setQuizToDelete(null);
  };

  return (
    <div>
      <PageHeader
        title="Quizzes Management"
        subtitle="Create quizzes with dynamic question blocks, answer options, and correct-answer mapping."
        actionLabel="Add Quiz"
        onAction={() => setIsModalOpen(true)}
      />

      {!quizzes.length ? (
        <EmptyState
          title="No quizzes available"
          description="Create your first quiz to test topic-level learning outcomes."
          actionLabel="Add Quiz"
          onAction={() => setIsModalOpen(true)}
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

                      <div className="mt-2 grid gap-2">
                        {question.options.map((option) => (
                          <div key={option.id} className="flex items-center justify-between rounded-lg bg-white px-3 py-2 text-sm">
                            <span>{option.id}. {option.text}</span>
                            {question.correctOptionId === option.id && <Badge tone="success">Correct</Badge>}
                          </div>
                        ))}
                      </div>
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
        open={isModalOpen}
        title="Create New Quiz"
        onClose={() => setIsModalOpen(false)}
        className="max-w-4xl"
      >
        <form className="flex max-h-[75vh] flex-col" onSubmit={addQuiz}>
          <div className="space-y-4 overflow-y-auto pr-1">
            <div>
              <label className="mb-1 block text-sm font-medium text-ink-700">Title of Quiz</label>
              <Input
                value={form.title}
                onChange={(event) => setForm((prev) => ({ ...prev, title: event.target.value }))}
                placeholder="Enter quiz title"
                required
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-ink-700">Description</label>
              <Textarea
                rows={3}
                value={form.description}
                onChange={(event) => setForm((prev) => ({ ...prev, description: event.target.value }))}
                placeholder="Describe the purpose of this quiz"
                required
              />
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-ink-900">Questions and Options</p>
                <Button type="button" variant="secondary" size="sm" onClick={addQuestionBlock}>
                  Add Question
                </Button>
              </div>

              {form.questions.map((question, questionIndex) => (
                <div key={`block-${questionIndex}`} className="rounded-xl border border-slate-200 p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">Question {questionIndex + 1}</p>
                    {form.questions.length > 1 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => removeQuestionBlock(questionIndex)}
                      >
                        Remove
                      </Button>
                    )}
                  </div>

                  <Input
                    placeholder="Question title"
                    value={question.title}
                    onChange={(event) => updateQuestionTitle(questionIndex, event.target.value)}
                    className="mb-3"
                    required
                  />

                  <div className="space-y-2">
                    {question.options.map((option) => (
                      <div key={option.id} className="grid gap-2 rounded-lg border border-slate-200 bg-surface-muted p-2 sm:grid-cols-[1fr_auto_auto] sm:items-center">
                        <Input
                          placeholder={`Option ${option.id}`}
                          value={option.text}
                          onChange={(event) => updateOption(questionIndex, option.id, event.target.value)}
                          required
                        />

                        <Select
                          value={question.correctOptionId === option.id ? option.id : ''}
                          onChange={() => setCorrectOption(questionIndex, option.id)}
                          className="sm:w-36"
                        >
                          <option value="">Mark as...</option>
                          <option value={option.id}>Correct Answer</option>
                        </Select>

                        {question.options.length > 2 && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => removeOption(questionIndex, option.id)}
                          >
                            Remove
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="mt-3"
                    onClick={() => addOption(questionIndex)}
                  >
                    Add Option
                  </Button>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 flex justify-end gap-2 border-t border-slate-200 pt-3">
            <Button type="button" variant="ghost" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Save Quiz</Button>
          </div>
        </form>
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
