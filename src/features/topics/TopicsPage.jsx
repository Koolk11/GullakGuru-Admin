'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import toast from 'react-hot-toast';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  MediaPreview,
  Modal,
  Pagination,
  PageHeader,
  Select,
  TableWrapper,
  Textarea
} from '../../components/ui';
import { createAdminTopic, deleteAdminTopic, fetchAdminTopics, updateAdminTopic, uploadAdminTopicMedia } from '../../services/topicsApi';

const PAGE_SIZE = 6;

const initialForm = {
  title: '',
  description: '',
  mediaType: 'image',
  mediaUrl: ''
};

const validateTopicForm = (form) => {
  const fieldErrors = {};

  const title = String(form.title || '').trim();
  const description = String(form.description || '').trim();
  const mediaType = String(form.mediaType || '').trim().toLowerCase();

  if (!title) fieldErrors.title = 'Topic title is required.';
  else if (title.length < 3 || title.length > 120) fieldErrors.title = 'Topic title should be 3-120 characters.';

  if (!description) fieldErrors.description = 'Description is required.';
  else if (description.length < 10 || description.length > 500) fieldErrors.description = 'Description should be 10-500 characters.';

  if (!mediaType) fieldErrors.mediaType = 'Image / Video is required.';
  else if (!['image', 'video'].includes(mediaType)) fieldErrors.mediaType = 'Media type must be image or video.';

  return fieldErrors;
};

function TopicsPage() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const queryFromUrl = searchParams.get('q') || '';
  const pageFromUrl = Math.max(1, Number(searchParams.get('page') || '1') || 1);

  const [topics, setTopics] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pageSize: PAGE_SIZE, totalItems: 0, totalPages: 1 });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingTopic, setEditingTopic] = useState(null);
  const [topicToDelete, setTopicToDelete] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [fieldErrors, setFieldErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [mediaFile, setMediaFile] = useState(null);
  const [mediaPreviewUrl, setMediaPreviewUrl] = useState('');

  const [searchValue, setSearchValue] = useState(queryFromUrl);
  const [currentPage, setCurrentPage] = useState(pageFromUrl);

  const hasMedia = useMemo(() => Boolean(mediaPreviewUrl || form.mediaUrl.trim()), [form.mediaUrl, mediaPreviewUrl]);

  const loadTopics = useCallback(
    async ({ query, page, withLoader = true }) => {
      if (withLoader) setIsLoading(true);
      setError('');

      try {
        const result = await fetchAdminTopics({
          q: query,
          page,
          pageSize: PAGE_SIZE
        });

        setTopics(result.items || []);
        setPagination(result.pagination || { page: 1, pageSize: PAGE_SIZE, totalItems: 0, totalPages: 1 });
        return result.pagination || { page: 1, pageSize: PAGE_SIZE, totalItems: 0, totalPages: 1 };
      } catch (loadError) {
        setTopics([]);
        setError(loadError.message || 'Unable to load topics.');
        return null;
      } finally {
        if (withLoader) setIsLoading(false);
      }
    },
    []
  );

  const syncUrl = (next) => {
    const params = new URLSearchParams(searchParams.toString());

    if (next.q) params.set('q', next.q);
    else params.delete('q');

    params.set('page', String(next.page || 1));
    router.replace(`${pathname}?${params.toString()}`);
  };

  useEffect(() => {
    setSearchValue(queryFromUrl);
    setCurrentPage(pageFromUrl);
  }, [queryFromUrl, pageFromUrl]);

  useEffect(() => {
    let isCancelled = false;

    const loadFromApi = async () => {
      const responsePagination = await loadTopics({
        query: queryFromUrl,
        page: pageFromUrl,
        withLoader: true
      });
      if (isCancelled || !responsePagination) return;
    };

    loadFromApi();
    return () => {
      isCancelled = true;
    };
  }, [loadTopics, pageFromUrl, queryFromUrl]);

  useEffect(() => {
    const totalPages = pagination.totalPages || 1;
    if (currentPage > totalPages) {
      const nextPage = totalPages;
      setCurrentPage(nextPage);
      syncUrl({ q: searchValue.trim(), page: nextPage });
    }
  }, [currentPage, pagination.totalPages, searchValue]);

  const closeTopicModal = () => {
    if (isSubmitting) return;
    setIsAddModalOpen(false);
    setEditingTopic(null);
    setForm(initialForm);
    setMediaFile(null);
    setMediaPreviewUrl('');
    setFieldErrors({});
  };

  const openCreateTopicModal = () => {
    setEditingTopic(null);
    setForm(initialForm);
    setMediaFile(null);
    setMediaPreviewUrl('');
    setFieldErrors({});
    setIsAddModalOpen(true);
  };

  const openEditTopicModal = (topic) => {
    setEditingTopic(topic);
    setForm({
      title: topic.title || '',
      description: topic.description || '',
      mediaType: topic.mediaType || 'image',
      mediaUrl: topic.mediaUrl || ''
    });
    setMediaFile(null);
    setMediaPreviewUrl(topic.mediaUrl || '');
    setFieldErrors({});
    setIsAddModalOpen(true);
  };

  const updateFormField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setFieldErrors((prev) => {
      if (!prev?.[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const updateMediaFile = (file) => {
    setMediaFile(file || null);
    setFieldErrors((prev) => {
      if (!prev?.mediaUrl) return prev;
      const next = { ...prev };
      delete next.mediaUrl;
      return next;
    });
  };

  useEffect(() => {
    if (!mediaFile) {
      if (editingTopic?.mediaUrl) setMediaPreviewUrl(editingTopic.mediaUrl);
      else setMediaPreviewUrl('');
      return undefined;
    }

    const objectUrl = URL.createObjectURL(mediaFile);
    setMediaPreviewUrl(objectUrl);
    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [editingTopic?.mediaUrl, mediaFile]);

  const handleSearchChange = (event) => {
    const nextValue = event.target.value;
    setSearchValue(nextValue);
    syncUrl({ q: nextValue.trim(), page: 1 });
  };

  const handlePageChange = (nextPage) => {
    if (nextPage < 1 || nextPage > (pagination.totalPages || 1)) return;
    setCurrentPage(nextPage);
    syncUrl({ q: searchValue.trim(), page: nextPage });
  };

  const handleSaveTopic = async (event) => {
    event.preventDefault();

    const nextFieldErrors = validateTopicForm(form);
    if (Object.keys(nextFieldErrors).length) {
      setFieldErrors(nextFieldErrors);
      return;
    }

    setIsSubmitting(true);
    setFieldErrors({});

    try {
      let mediaUrl = String(form.mediaUrl || '').trim();
      if (mediaFile) {
        const uploaded = await uploadAdminTopicMedia({
          mediaType: form.mediaType,
          file: mediaFile
        });
        mediaUrl = uploaded.mediaUrl;
      }

      if (!mediaUrl) {
        setFieldErrors({ mediaUrl: 'Please upload a media file.' });
        setIsSubmitting(false);
        return;
      }

      if (editingTopic?.id) {
        const result = await updateAdminTopic({
          topicId: editingTopic.id,
          title: form.title,
          description: form.description,
          mediaType: form.mediaType,
          mediaUrl
        });
        toast.success(result.message);
      } else {
        const result = await createAdminTopic({
          title: form.title,
          description: form.description,
          mediaType: form.mediaType,
          mediaUrl
        });
        toast.success(result.message);
      }

      closeTopicModal();
      const nextQuery = searchValue.trim();
      setCurrentPage(1);
      syncUrl({ q: nextQuery, page: 1 });
      await loadTopics({ query: nextQuery, page: 1, withLoader: false });
    } catch (saveError) {
      if (saveError?.fieldErrors && typeof saveError.fieldErrors === 'object') {
        setFieldErrors(saveError.fieldErrors);
      }
      toast.error(saveError.message || 'Unable to save topic.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const confirmDelete = async () => {
    if (!topicToDelete?.id) return;

    setIsDeleting(true);
    try {
      const result = await deleteAdminTopic({ topicId: topicToDelete.id });
      setTopicToDelete(null);
      toast.success(result.message);
      const nextQuery = searchValue.trim();
      const loaded = await loadTopics({ query: nextQuery, page: currentPage, withLoader: false });
      const nextPage = Math.min(currentPage, loaded?.totalPages || 1);
      setCurrentPage(nextPage);
      syncUrl({ q: nextQuery, page: nextPage });
    } catch (deleteError) {
      toast.error(deleteError.message || 'Unable to delete topic.');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Topics Management"
        subtitle="Manage educational topics, media, and content metadata from one place."
        actionLabel="Add Topic"
        onAction={openCreateTopicModal}
      />

      <Card className="mb-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-ink-900">Topics Directory</p>
            <p className="text-xs text-ink-500">{pagination.totalItems || 0} topics shown</p>
          </div>
          <Input
            value={searchValue}
            onChange={handleSearchChange}
            placeholder="Search by topic title, description, or media type"
            className="sm:w-80"
          />
        </div>
      </Card>

      {error ? <Card className="mb-4 border-red-200 bg-red-50/70 p-3 text-sm font-medium text-red-700">{error}</Card> : null}

      {isLoading ? (
        <Card className="p-5 text-sm text-ink-600">Loading topics...</Card>
      ) : !topics.length ? (
        <EmptyState
          title="No topics available"
          description="Add your first topic with image/video media to start building curriculum content."
          actionLabel="Add Topic"
          onAction={openCreateTopicModal}
        />
      ) : (
        <>
          <TableWrapper>
            <TableWrapper.Head>
              <TableWrapper.Row>
                <TableWrapper.Th>Topic</TableWrapper.Th>
                <TableWrapper.Th>Media Preview</TableWrapper.Th>
                <TableWrapper.Th>Description</TableWrapper.Th>
                <TableWrapper.Th>Media Items</TableWrapper.Th>
                <TableWrapper.Th>Lessons</TableWrapper.Th>
                <TableWrapper.Th>Videos</TableWrapper.Th>
                <TableWrapper.Th className="text-right">Action</TableWrapper.Th>
              </TableWrapper.Row>
            </TableWrapper.Head>

            <TableWrapper.Body>
              {topics.map((topic) => (
                <TableWrapper.Row key={topic.id}>
                  <TableWrapper.Td>
                    <p className="font-semibold text-ink-900">{topic.title}</p>
                    <p className="text-xs text-ink-500">{topic.id}</p>
                  </TableWrapper.Td>
                  <TableWrapper.Td>
                    <MediaPreview type={topic.mediaType} url={topic.mediaUrl} alt={topic.title} />
                  </TableWrapper.Td>
                  <TableWrapper.Td className="max-w-sm">
                    <p className="line-clamp-3 text-sm text-ink-700">{topic.description}</p>
                  </TableWrapper.Td>
                  <TableWrapper.Td>
                    <div className="flex flex-wrap gap-2">
                      {(Array.isArray(topic.mediaItems) ? topic.mediaItems : []).map((item) => (
                        <Badge key={item.id || `${topic.id}-${item.type}-${item.url}`} tone="brand" className="uppercase">
                          {item.type}
                        </Badge>
                      ))}
                    </div>
                  </TableWrapper.Td>
                  <TableWrapper.Td>
                    <Badge tone="neutral">{Number(topic.lessonsCount || 0)}</Badge>
                  </TableWrapper.Td>
                  <TableWrapper.Td>
                    <Badge tone="success">{topic.videosAdded}</Badge>
                  </TableWrapper.Td>
                  <TableWrapper.Td className="text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEditTopicModal(topic)}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-100 hover:text-ink-900"
                        title="Edit topic"
                        aria-label={`Edit ${topic.title}`}
                      >
                        <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
                          <path d="M3 17.25V21h3.75l11-11-3.75-3.75-11 11zM20.71 7.04a1 1 0 0 0 0-1.41L18.37 3.29a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z" />
                        </svg>
                      </button>
                      <button
                        type="button"
                        onClick={() => setTopicToDelete(topic)}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-red-200 bg-red-50 text-red-600 transition hover:bg-red-100"
                        title="Delete topic"
                        aria-label={`Delete ${topic.title}`}
                      >
                        <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
                          <path d="M9 3h6l1 2h4v2H4V5h4l1-2zm-2 6h2v9H7V9zm4 0h2v9h-2V9zm4 0h2v9h-2V9z" />
                        </svg>
                      </button>
                      <Link
                        href={`/topics/${topic.id}`}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-100 hover:text-ink-900"
                        title="View topic details"
                        aria-label={`View details for ${topic.title}`}
                      >
                        <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
                          <path d="M12 5c5.12 0 8.57 2.65 10.3 6-1.73 3.35-5.18 6-10.3 6S3.43 14.35 1.7 11C3.43 7.65 6.88 5 12 5zm0 2C8.44 7 5.89 8.68 4.33 11 5.89 13.32 8.44 15 12 15s6.11-1.68 7.67-4C18.11 8.68 15.56 7 12 7zm0 2.5A1.5 1.5 0 1 1 10.5 11 1.5 1.5 0 0 1 12 9.5z" />
                        </svg>
                      </Link>
                    </div>
                  </TableWrapper.Td>
                </TableWrapper.Row>
              ))}
            </TableWrapper.Body>
          </TableWrapper>
          <Pagination
            totalItems={pagination.totalItems || 0}
            pageSize={PAGE_SIZE}
            currentPage={currentPage}
            onPageChange={handlePageChange}
          />
        </>
      )}

      <Modal open={isAddModalOpen} title={editingTopic ? 'Edit Topic' : 'Add New Topic'} onClose={closeTopicModal}>
        <form className="space-y-4" onSubmit={handleSaveTopic} noValidate>
          <div>
            <label className="mb-1 block text-sm font-medium text-ink-700">Title</label>
            <Input
              value={form.title}
              onChange={(event) => updateFormField('title', event.target.value)}
              placeholder="Enter topic title"
            />
            {fieldErrors.title ? <p className="mt-1 text-xs font-medium text-red-600">{fieldErrors.title}</p> : null}
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-ink-700">Image / Video</label>
            <Select
              value={form.mediaType}
              onChange={(event) => updateFormField('mediaType', event.target.value)}
            >
              <option value="image">Image</option>
              <option value="video">Video</option>
            </Select>
            {fieldErrors.mediaType ? <p className="mt-1 text-xs font-medium text-red-600">{fieldErrors.mediaType}</p> : null}
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-ink-700">Upload Media</label>
            <Input
              type="file"
              accept="image/*,video/*"
              onChange={(event) => updateMediaFile(event.target.files?.[0] || null)}
              className="h-auto p-2 file:mr-3 file:rounded-lg file:border-0 file:bg-brand-100 file:px-3 file:py-2 file:text-brand-800"
            />
            {fieldErrors.mediaUrl ? <p className="mt-1 text-xs font-medium text-red-600">{fieldErrors.mediaUrl}</p> : null}
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-ink-700">Description</label>
            <Textarea
              rows={3}
              value={form.description}
              onChange={(event) => updateFormField('description', event.target.value)}
              placeholder="Enter a concise topic description"
            />
            {fieldErrors.description ? <p className="mt-1 text-xs font-medium text-red-600">{fieldErrors.description}</p> : null}
          </div>

          {hasMedia && (
            <div className="rounded-xl border border-slate-200 bg-surface-muted p-3">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-500">Media Preview</p>
              <MediaPreview
                type={form.mediaType}
                url={mediaPreviewUrl || form.mediaUrl}
                className="h-48 w-full"
              />
            </div>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="ghost" onClick={closeTopicModal} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting} className="w-28 justify-center">
              {isSubmitting ? 'Saving...' : editingTopic ? 'Save Topic' : 'Add Topic'}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(topicToDelete)}
        title="Delete Topic"
        onClose={() => setTopicToDelete(null)}
        className="max-w-md"
      >
        <p className="text-sm text-ink-600">
          Are you sure you want to delete <span className="font-semibold text-ink-900">{topicToDelete?.title}</span>? This action cannot be undone.
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={() => setTopicToDelete(null)} disabled={isDeleting}>
            Cancel
          </Button>
          <Button type="button" variant="danger" onClick={confirmDelete} disabled={isDeleting} className="w-28 justify-center">
            {isDeleting ? 'Deleting...' : 'Delete Topic'}
          </Button>
        </div>
      </Modal>
    </div>
  );
}

export default TopicsPage;
