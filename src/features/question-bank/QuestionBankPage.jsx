import { useEffect, useMemo, useState } from 'react';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Modal,
  Pagination,
  PageHeader,
  Select,
  SolutionDisplay,
  Textarea
} from '../../components/ui';
import { questionsData, topicsData } from '../../data';

const PAGE_SIZE = 5;

const initialForm = {
  topicId: topicsData[0]?.id || '',
  title: '',
  solutionType: 'text',
  solutionText: '',
  solutionMediaUrl: ''
};

function QuestionBankPage() {
  const [questions, setQuestions] = useState(questionsData);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [questionToDelete, setQuestionToDelete] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [currentPage, setCurrentPage] = useState(1);

  const topicNameMap = useMemo(
    () => Object.fromEntries(topicsData.map((topic) => [topic.id, topic.title])),
    []
  );
  const totalPages = Math.max(1, Math.ceil(questions.length / PAGE_SIZE));
  const paginatedQuestions = useMemo(() => {
    const startIndex = (currentPage - 1) * PAGE_SIZE;
    return questions.slice(startIndex, startIndex + PAGE_SIZE);
  }, [currentPage, questions]);

  useEffect(() => {
    setCurrentPage((prev) => Math.min(prev, totalPages));
  }, [totalPages]);

  const handleAddQuestion = (event) => {
    event.preventDefault();

    const newQuestion = {
      id: `Q-${String(questions.length + 1).padStart(3, '0')}`,
      topicId: form.topicId,
      title: form.title,
      solutionType: form.solutionType,
      solutionText: form.solutionType === 'text' ? form.solutionText : '',
      solutionMediaUrl: form.solutionType !== 'text' ? form.solutionMediaUrl : '',
      createdAt: new Date().toISOString().slice(0, 10)
    };

    setQuestions((prev) => [newQuestion, ...prev]);
    setCurrentPage(1);
    setForm(initialForm);
    setIsAddModalOpen(false);
  };

  const confirmDelete = () => {
    if (!questionToDelete) return;

    setQuestions((prev) => prev.filter((item) => item.id !== questionToDelete.id));
    setQuestionToDelete(null);
  };

  return (
    <div>
      <PageHeader
        title="Question Bank Management"
        subtitle="Manage topic-wise questions with text, image, or video solutions."
        actionLabel="Add Question"
        onAction={() => setIsAddModalOpen(true)}
      />

      {!questions.length ? (
        <EmptyState
          title="No questions available"
          description="Add your first question to start building the question bank."
          actionLabel="Add Question"
          onAction={() => setIsAddModalOpen(true)}
        />
      ) : (
        <>
          <div className="space-y-4">
            {paginatedQuestions.map((question) => (
              <Card
                key={question.id}
                title={question.title}
                subtitle={`Topic: ${topicNameMap[question.topicId] || question.topicId}`}
                action={
                  <button
                    type="button"
                    onClick={() => setQuestionToDelete(question)}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-red-200 bg-red-50 text-red-600 transition hover:bg-red-100"
                    title="Delete question"
                    aria-label={`Delete ${question.title}`}
                  >
                    <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
                      <path d="M9 3h6l1 2h4v2H4V5h4l1-2zm-2 6h2v9H7V9zm4 0h2v9h-2V9zm4 0h2v9h-2V9z" />
                    </svg>
                  </button>
                }
              >
                <Badge tone="brand" className="uppercase">
                  Solution: {question.solutionType}
                </Badge>
                <SolutionDisplay
                  solutionType={question.solutionType}
                  solutionText={question.solutionText}
                  solutionMediaUrl={question.solutionMediaUrl}
                />
              </Card>
            ))}
          </div>
          <Pagination
            totalItems={questions.length}
            pageSize={PAGE_SIZE}
            currentPage={currentPage}
            onPageChange={setCurrentPage}
          />
        </>
      )}

      <Modal open={isAddModalOpen} title="Add New Question" onClose={() => setIsAddModalOpen(false)}>
        <form className="space-y-4" onSubmit={handleAddQuestion}>
          <div>
            <label className="mb-1 block text-sm font-medium text-ink-700">Select Topic</label>
            <Select
              value={form.topicId}
              onChange={(event) => setForm((prev) => ({ ...prev, topicId: event.target.value }))}
            >
              {topicsData.map((topic) => (
                <option key={topic.id} value={topic.id}>
                  {topic.title}
                </option>
              ))}
            </Select>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-ink-700">Question Title</label>
            <Textarea
              rows={3}
              value={form.title}
              onChange={(event) => setForm((prev) => ({ ...prev, title: event.target.value }))}
              placeholder="Type question title"
              required
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-ink-700">Solution Type</label>
            <Select
              value={form.solutionType}
              onChange={(event) =>
                setForm((prev) => ({
                  ...prev,
                  solutionType: event.target.value,
                  solutionText: '',
                  solutionMediaUrl: ''
                }))
              }
            >
              <option value="text">Text</option>
              <option value="image">Image</option>
              <option value="video">Video</option>
            </Select>
          </div>

          {form.solutionType === 'text' ? (
            <div>
              <label className="mb-1 block text-sm font-medium text-ink-700">Solution Text</label>
              <Textarea
                rows={3}
                value={form.solutionText}
                onChange={(event) => setForm((prev) => ({ ...prev, solutionText: event.target.value }))}
                placeholder="Write the solution explanation"
                required
              />
            </div>
          ) : (
            <>
              <div>
                <label className="mb-1 block text-sm font-medium text-ink-700">Solution Media URL</label>
                <Input
                  value={form.solutionMediaUrl}
                  onChange={(event) => setForm((prev) => ({ ...prev, solutionMediaUrl: event.target.value }))}
                  placeholder="Paste image/video URL"
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-ink-700">Upload Placeholder</label>
                <Input
                  type="file"
                  accept={form.solutionType === 'image' ? 'image/*' : 'video/*'}
                  className="h-auto p-2 file:mr-3 file:rounded-lg file:border-0 file:bg-brand-100 file:px-3 file:py-2 file:text-brand-800"
                />
              </div>
            </>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="ghost" onClick={() => setIsAddModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Add Question</Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(questionToDelete)}
        title="Delete Question"
        onClose={() => setQuestionToDelete(null)}
        className="max-w-md"
      >
        <p className="text-sm text-ink-600">
          Delete <span className="font-semibold text-ink-900">{questionToDelete?.title}</span>? This action cannot be undone.
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={() => setQuestionToDelete(null)}>
            Cancel
          </Button>
          <Button type="button" variant="danger" onClick={confirmDelete}>
            Delete Question
          </Button>
        </div>
      </Modal>
    </div>
  );
}

export default QuestionBankPage;
