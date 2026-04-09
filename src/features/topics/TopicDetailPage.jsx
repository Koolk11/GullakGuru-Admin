'use client';

import Link from 'next/link';
import { useMemo, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Badge, Button, Card, EmptyState, Input, MediaPreview, Modal, Select, Textarea } from '../../components/ui';
import {
  createAdminTopicLesson,
  deleteAdminTopicLesson,
  fetchAdminTopicDetail,
  fetchAdminTopicLessons,
  uploadAdminTopicMedia,
  updateAdminTopicLesson
} from '../../services/topicsApi';

const initialLessonForm = {
  title: '',
  description: '',
  mediaType: 'image',
  mediaUrl: ''
};

const validateLessonForm = (form) => {
  const fieldErrors = {};

  const title = String(form.title || '').trim();
  const description = String(form.description || '').trim();
  const mediaType = String(form.mediaType || '').trim().toLowerCase();

  if (!title) fieldErrors.title = 'Lesson title is required.';
  else if (title.length < 3 || title.length > 120) fieldErrors.title = 'Lesson title should be 3-120 characters.';

  if (!description) fieldErrors.description = 'Description is required.';
  else if (description.length < 10 || description.length > 500) fieldErrors.description = 'Description should be 10-500 characters.';

  if (!['image', 'video'].includes(mediaType)) {
    fieldErrors.mediaType = 'Media type must be image or video.';
  }

  return {
    ok: Object.keys(fieldErrors).length === 0,
    fieldErrors
  };
};

function TopicDetailPage({ topicId }) {
  const [topic, setTopic] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [lessons, setLessons] = useState([]);
  const [isLessonModalOpen, setIsLessonModalOpen] = useState(false);
  const [editingLesson, setEditingLesson] = useState(null);
  const [lessonToDelete, setLessonToDelete] = useState(null);
  const [lessonForm, setLessonForm] = useState(initialLessonForm);
  const [lessonFieldErrors, setLessonFieldErrors] = useState({});
  const [isSubmittingLesson, setIsSubmittingLesson] = useState(false);
  const [isDeletingLesson, setIsDeletingLesson] = useState(false);
  const [lessonMediaFile, setLessonMediaFile] = useState(null);
  const [lessonMediaPreviewUrl, setLessonMediaPreviewUrl] = useState('');

  useEffect(() => {
    let isCancelled = false;

    const load = async () => {
      setIsLoading(true);
      setError('');
      try {
        const result = await fetchAdminTopicDetail({ topicId });
        if (isCancelled) return;
        setTopic(result.topic || null);
        setLessons(Array.isArray(result.lessons) ? result.lessons : []);
      } catch (loadError) {
        if (isCancelled) return;
        setTopic(null);
        setLessons([]);
        setError(loadError.message || 'Unable to load topic details.');
      } finally {
        if (!isCancelled) setIsLoading(false);
      }
    };

    load();
    return () => {
      isCancelled = true;
    };
  }, [topicId]);

  const lessonsSummary = useMemo(() => {
    const totalLessons = lessons.length;
    const videoLessons = lessons.filter((lesson) => lesson.mediaType === 'video').length;
    const imageLessons = lessons.filter((lesson) => lesson.mediaType === 'image').length;

    return {
      totalLessons,
      videoLessons,
      imageLessons
    };
  }, [lessons]);

  const sortedLessons = useMemo(
    () => [...lessons].sort((a, b) => Number(a.order) - Number(b.order)),
    [lessons]
  );

  const closeLessonModal = () => {
    if (isSubmittingLesson) return;
    setIsLessonModalOpen(false);
    setEditingLesson(null);
    setLessonForm(initialLessonForm);
    setLessonMediaFile(null);
    setLessonMediaPreviewUrl('');
    setLessonFieldErrors({});
  };

  const openCreateLessonModal = () => {
    setEditingLesson(null);
    setLessonFieldErrors({});
    setLessonForm({
      ...initialLessonForm,
      mediaType: 'image'
    });
    setLessonMediaFile(null);
    setLessonMediaPreviewUrl('');
    setIsLessonModalOpen(true);
  };

  const openEditLessonModal = (lesson) => {
    setEditingLesson(lesson);
    setLessonFieldErrors({});
    setLessonForm({
      title: lesson.title,
      description: lesson.description,
      mediaType: lesson.mediaType,
      mediaUrl: lesson.mediaUrl
    });
    setLessonMediaFile(null);
    setLessonMediaPreviewUrl(lesson.mediaUrl || '');
    setIsLessonModalOpen(true);
  };

  const updateLessonField = (field, value) => {
    setLessonForm((prev) => ({ ...prev, [field]: value }));
    setLessonFieldErrors((prev) => {
      if (!prev?.[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const updateLessonMediaFile = (file) => {
    setLessonMediaFile(file || null);
    setLessonFieldErrors((prev) => {
      if (!prev?.mediaUrl) return prev;
      const next = { ...prev };
      delete next.mediaUrl;
      return next;
    });
  };

  useEffect(() => {
    if (!lessonMediaFile) {
      if (editingLesson?.mediaUrl) setLessonMediaPreviewUrl(editingLesson.mediaUrl);
      else setLessonMediaPreviewUrl('');
      return undefined;
    }

    const objectUrl = URL.createObjectURL(lessonMediaFile);
    setLessonMediaPreviewUrl(objectUrl);
    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [editingLesson?.mediaUrl, lessonMediaFile]);

  const refreshLessons = async () => {
    if (!topic?.id) return;
    const result = await fetchAdminTopicLessons({ topicId: topic.id });
    setLessons(Array.isArray(result.items) ? result.items : []);
  };

  const saveLesson = async (event) => {
    event.preventDefault();
    if (isSubmittingLesson) return;

    const validation = validateLessonForm(lessonForm);
    if (!validation.ok) {
      setLessonFieldErrors(validation.fieldErrors);
      return;
    }

    const payload = {
      title: lessonForm.title.trim(),
      description: lessonForm.description.trim(),
      mediaType: lessonForm.mediaType,
      mediaUrl: lessonForm.mediaUrl.trim()
    };

    setIsSubmittingLesson(true);
    setLessonFieldErrors({});
    try {
      let mediaUrl = payload.mediaUrl;
      if (lessonMediaFile) {
        const uploaded = await uploadAdminTopicMedia({
          mediaType: lessonForm.mediaType,
          file: lessonMediaFile
        });
        mediaUrl = uploaded.mediaUrl;
      }

      if (!mediaUrl) {
        setLessonFieldErrors({ mediaUrl: 'Please upload a media file.' });
        setIsSubmittingLesson(false);
        return;
      }

      if (editingLesson?.id) {
        const result = await updateAdminTopicLesson({
          topicId: topic.id,
          lessonId: editingLesson.id,
          ...payload,
          mediaUrl
        });
        setLessons((prev) => prev.map((lesson) => (lesson.id === editingLesson.id ? result.item : lesson)));
        toast.success(result.message || 'Lesson updated successfully.');
      } else {
        const result = await createAdminTopicLesson({
          topicId: topic.id,
          ...payload,
          mediaUrl
        });
        setLessons((prev) => [...prev, result.item]);
        toast.success(result.message || 'Lesson added successfully.');
      }
      await refreshLessons();
      closeLessonModal();
    } catch (saveError) {
      if (saveError?.fieldErrors && typeof saveError.fieldErrors === 'object') {
        setLessonFieldErrors(saveError.fieldErrors);
      }
      toast.error(saveError.message || 'Unable to save lesson.');
    } finally {
      setIsSubmittingLesson(false);
    }
  };

  const confirmDeleteLesson = async () => {
    if (isDeletingLesson) return;
    if (!lessonToDelete?.id) return;

    setIsDeletingLesson(true);
    try {
      const result = await deleteAdminTopicLesson({
        topicId: topic.id,
        lessonId: lessonToDelete.id
      });
      setLessons((prev) => prev.filter((lesson) => lesson.id !== lessonToDelete.id));
      setLessonToDelete(null);
      toast.success(result.message || 'Lesson deleted successfully.');
    } catch (deleteError) {
      toast.error(deleteError.message || 'Unable to delete lesson.');
    } finally {
      setIsDeletingLesson(false);
    }
  };

  if (isLoading) {
    return <Card className="p-5 text-sm text-ink-600">Loading topic details...</Card>;
  }

  if (error) {
    return (
      <div className="space-y-4">
        <Card className="border-red-200 bg-red-50/70 p-4 text-sm font-medium text-red-700">{error}</Card>
        <Link
          href="/topics"
          className="inline-flex h-10 items-center justify-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          Back to Topics
        </Link>
      </div>
    );
  }

  if (!topic) {
    return <EmptyState title="Topic not found" description="This topic may have been removed or is unavailable." />;
  }

  return (
    <div className="space-y-5">
      <Card className="overflow-hidden border-none bg-gradient-to-r from-brand-700 via-brand-600 to-brand-500 text-white shadow-soft">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-100">Topic Detail</p>
            <h3 className="mt-1 text-2xl font-extrabold text-white">{topic.title}</h3>
            <p className="mt-2 max-w-3xl text-sm text-brand-100">{topic.description}</p>
          </div>
          <Link
            href="/topics"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/35 bg-white/15 text-white transition hover:bg-white/25"
            title="Back to topics"
            aria-label="Back to topics"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current" aria-hidden="true">
              <path d="M14.71 6.29a1 1 0 0 1 0 1.41L10.41 12l4.3 4.29a1 1 0 1 1-1.42 1.42l-5-5a1 1 0 0 1 0-1.42l5-5a1 1 0 0 1 1.42 0z" />
            </svg>
          </Link>
        </div>
      </Card>

      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <Card title="Primary Media" subtitle="Hero media selected for this topic">
          <MediaPreview type={topic.mediaType} url={topic.mediaUrl} alt={topic.title} className="h-72 w-full" />
        </Card>

        <Card title="Topic Metrics" subtitle="Quick metadata and content status">
          <div className="space-y-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Topic ID</p>
              <p className="mt-1 text-sm font-bold text-ink-900">{topic.id}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Media Type</p>
              <div className="mt-2">
                <Badge tone="brand" className="uppercase">
                  {topic.mediaType}
                </Badge>
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Videos Added</p>
              <p className="mt-1 text-sm font-bold text-ink-900">{lessonsSummary.videoLessons}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Created On</p>
              <p className="mt-1 text-sm font-bold text-ink-900">{topic.createdAt}</p>
            </div>
          </div>
        </Card>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="bg-gradient-to-br from-brand-50 to-white">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">Total Lessons</p>
          <p className="mt-2 text-3xl font-extrabold text-brand-700">{lessonsSummary.totalLessons}</p>
        </Card>
        <Card className="border-0 bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-soft">
          <p className="text-xs font-semibold uppercase tracking-wide text-emerald-100">Video Lessons</p>
          <p className="mt-2 text-3xl font-extrabold">{lessonsSummary.videoLessons}</p>
        </Card>
        <Card className="bg-gradient-to-br from-brand-50 to-white">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">Image Lessons</p>
          <p className="mt-2 text-3xl font-extrabold text-brand-700">{lessonsSummary.imageLessons}</p>
        </Card>
      </div>

      <Card
        title="Topic Lessons"
        subtitle="Create lessons inside this syllabus topic to track completion and progress on student web."
        action={
          <Button type="button" size="sm" onClick={openCreateLessonModal} className="w-28 justify-center" disabled={isSubmittingLesson}>
            Add Lesson
          </Button>
        }
      >
        {!sortedLessons.length ? (
          <EmptyState
            title="No lessons added yet"
            description="Add the first lesson for this topic to start building a structured syllabus path."
            actionLabel="Add Lesson"
            onAction={openCreateLessonModal}
          />
        ) : (
          <div className="space-y-3">
            {sortedLessons.map((lesson) => (
              <div
                key={lesson.id}
                className="rounded-xl border border-slate-200 bg-slate-50 p-4 transition hover:border-slate-300"
              >
                <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone="brand">Lesson {lesson.order}</Badge>
                      <Badge tone="neutral" className="uppercase">{lesson.mediaType}</Badge>
                    </div>
                    <h4 className="text-base font-bold text-ink-900">{lesson.title}</h4>
                    <p className="text-sm text-ink-700">{lesson.description}</p>
                    <div className="mt-2 max-w-xs">
                      <MediaPreview type={lesson.mediaType} url={lesson.mediaUrl} alt={lesson.title} className="h-24 w-full" />
                    </div>
                    <p className="text-xs text-ink-500 break-all">Media URL: <span className="font-medium">{lesson.mediaUrl}</span></p>
                  </div>

                  <div className="inline-flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEditLessonModal(lesson)}
                      disabled={isSubmittingLesson || isDeletingLesson}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-100 hover:text-ink-900"
                      title="Edit lesson"
                      aria-label={`Edit ${lesson.title}`}
                    >
                      <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
                        <path d="M3 17.25V21h3.75l11-11-3.75-3.75-11 11zM20.71 7.04a1 1 0 0 0 0-1.41L18.37 3.29a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z" />
                      </svg>
                    </button>
                    <button
                      type="button"
                      onClick={() => setLessonToDelete(lesson)}
                      disabled={isSubmittingLesson || isDeletingLesson}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-red-200 bg-red-50 text-red-600 transition hover:bg-red-100"
                      title="Delete lesson"
                      aria-label={`Delete ${lesson.title}`}
                    >
                      <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
                        <path d="M9 3h6l1 2h4v2H4V5h4l1-2zm-2 6h2v9H7V9zm4 0h2v9h-2V9zm4 0h2v9h-2V9z" />
                      </svg>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Modal
        open={isLessonModalOpen}
        title={editingLesson ? 'Edit Lesson' : 'Add Lesson'}
        onClose={closeLessonModal}
        className="max-w-2xl"
      >
        <form className="space-y-4" onSubmit={saveLesson} noValidate>
          <div>
            <label className="mb-1 block text-sm font-medium text-ink-700">Lesson Title</label>
            <Input
              value={lessonForm.title}
              onChange={(event) => updateLessonField('title', event.target.value)}
              placeholder="Enter lesson title"
            />
            {lessonFieldErrors.title ? <p className="mt-1 text-xs font-medium text-red-600">{lessonFieldErrors.title}</p> : null}
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-ink-700">Description</label>
            <Textarea
              rows={3}
              value={lessonForm.description}
              onChange={(event) => updateLessonField('description', event.target.value)}
              placeholder="Enter a concise lesson description"
            />
            {lessonFieldErrors.description ? (
              <p className="mt-1 text-xs font-medium text-red-600">{lessonFieldErrors.description}</p>
            ) : null}
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-ink-700">Image / Video</label>
            <Select
              value={lessonForm.mediaType}
              onChange={(event) => updateLessonField('mediaType', event.target.value)}
            >
              <option value="image">Image</option>
              <option value="video">Video</option>
            </Select>
            {lessonFieldErrors.mediaType ? (
              <p className="mt-1 text-xs font-medium text-red-600">{lessonFieldErrors.mediaType}</p>
            ) : null}
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-ink-700">Upload Media</label>
            <Input
              type="file"
              accept="image/*,video/*"
              onChange={(event) => updateLessonMediaFile(event.target.files?.[0] || null)}
              className="h-auto p-2 file:mr-3 file:rounded-lg file:border-0 file:bg-brand-100 file:px-3 file:py-2 file:text-brand-800"
            />
            {lessonFieldErrors.mediaUrl ? (
              <p className="mt-1 text-xs font-medium text-red-600">{lessonFieldErrors.mediaUrl}</p>
            ) : null}
          </div>

          {(lessonMediaPreviewUrl || lessonForm.mediaUrl) ? (
            <div className="rounded-xl border border-slate-200 bg-surface-muted p-3">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-500">Media Preview</p>
              <MediaPreview type={lessonForm.mediaType} url={lessonMediaPreviewUrl || lessonForm.mediaUrl} className="h-40 w-full" />
            </div>
          ) : null}

          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={closeLessonModal} disabled={isSubmittingLesson}>
              Cancel
            </Button>
            <Button type="submit" className="w-32 justify-center" disabled={isSubmittingLesson}>
              {isSubmittingLesson ? 'Saving...' : editingLesson ? 'Save Lesson' : 'Add Lesson'}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(lessonToDelete)}
        title="Delete Lesson"
        onClose={() => (isDeletingLesson ? null : setLessonToDelete(null))}
        className="max-w-md"
      >
        <p className="text-sm text-ink-600">
          Delete <span className="font-semibold text-ink-900">{lessonToDelete?.title}</span> from this topic?
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={() => setLessonToDelete(null)} disabled={isDeletingLesson}>
            Cancel
          </Button>
          <Button type="button" variant="danger" onClick={confirmDeleteLesson} className="w-32 justify-center" disabled={isDeletingLesson}>
            {isDeletingLesson ? 'Deleting...' : 'Delete Lesson'}
          </Button>
        </div>
      </Modal>
    </div>
  );
}

export default TopicDetailPage;
