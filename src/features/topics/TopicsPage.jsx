import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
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
import { topicsData } from '../../data';

const PAGE_SIZE = 6;

const initialForm = {
  title: '',
  description: '',
  mediaType: 'image',
  mediaUrl: ''
};

function TopicsPage() {
  const [topics, setTopics] = useState(topicsData);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [topicToDelete, setTopicToDelete] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [currentPage, setCurrentPage] = useState(1);

  const hasMedia = useMemo(() => Boolean(form.mediaUrl.trim()), [form.mediaUrl]);
  const totalPages = Math.max(1, Math.ceil(topics.length / PAGE_SIZE));
  const paginatedTopics = useMemo(() => {
    const startIndex = (currentPage - 1) * PAGE_SIZE;
    return topics.slice(startIndex, startIndex + PAGE_SIZE);
  }, [currentPage, topics]);

  useEffect(() => {
    setCurrentPage((prev) => Math.min(prev, totalPages));
  }, [totalPages]);

  const handleAddTopic = (event) => {
    event.preventDefault();

    const newId = `TOP-${String(topics.length + 1).padStart(3, '0')}`;
    const mediaId = `MED-${String(topics.length + 20).padStart(3, '0')}`;

    const newTopic = {
      id: newId,
      title: form.title,
      description: form.description,
      mediaType: form.mediaType,
      mediaUrl: form.mediaUrl,
      mediaItems: [{ id: mediaId, type: form.mediaType, url: form.mediaUrl }],
      videosAdded: form.mediaType === 'video' ? 1 : 0,
      createdAt: new Date().toISOString().slice(0, 10)
    };

    setTopics((prev) => [newTopic, ...prev]);
    setCurrentPage(1);
    setForm(initialForm);
    setIsAddModalOpen(false);
  };

  const confirmDelete = () => {
    if (!topicToDelete) return;

    setTopics((prev) => prev.filter((topic) => topic.id !== topicToDelete.id));
    setTopicToDelete(null);
  };

  return (
    <div>
      <PageHeader
        title="Topics Management"
        subtitle="Manage educational topics, media, and content metadata from one place."
        actionLabel="Add Topic"
        onAction={() => setIsAddModalOpen(true)}
      />

      {!topics.length ? (
        <EmptyState
          title="No topics available"
          description="Add your first topic with image/video media to start building curriculum content."
          actionLabel="Add Topic"
          onAction={() => setIsAddModalOpen(true)}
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
                <TableWrapper.Th>Videos</TableWrapper.Th>
                <TableWrapper.Th className="text-right">Action</TableWrapper.Th>
              </TableWrapper.Row>
            </TableWrapper.Head>

            <TableWrapper.Body>
              {paginatedTopics.map((topic) => (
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
                      {topic.mediaItems.map((item) => (
                        <Badge key={item.id} tone="brand" className="uppercase">
                          {item.type}
                        </Badge>
                      ))}
                    </div>
                  </TableWrapper.Td>
                  <TableWrapper.Td>
                    <Badge tone="success">{topic.videosAdded}</Badge>
                  </TableWrapper.Td>
                  <TableWrapper.Td className="text-right">
                    <div className="inline-flex items-center gap-2">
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
                    </div>
                  </TableWrapper.Td>
                </TableWrapper.Row>
              ))}
            </TableWrapper.Body>
          </TableWrapper>
          <Pagination
            totalItems={topics.length}
            pageSize={PAGE_SIZE}
            currentPage={currentPage}
            onPageChange={setCurrentPage}
          />
        </>
      )}

      <Modal open={isAddModalOpen} title="Add New Topic" onClose={() => setIsAddModalOpen(false)}>
        <form className="space-y-4" onSubmit={handleAddTopic}>
          <div>
            <label className="mb-1 block text-sm font-medium text-ink-700">Title</label>
            <Input
              value={form.title}
              onChange={(event) => setForm((prev) => ({ ...prev, title: event.target.value }))}
              placeholder="Enter topic title"
              required
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-ink-700">Image / Video</label>
            <Select
              value={form.mediaType}
              onChange={(event) => setForm((prev) => ({ ...prev, mediaType: event.target.value }))}
            >
              <option value="image">Image</option>
              <option value="video">Video</option>
            </Select>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-ink-700">Media URL</label>
            <Input
              value={form.mediaUrl}
              onChange={(event) => setForm((prev) => ({ ...prev, mediaUrl: event.target.value }))}
              placeholder="Paste image or video URL"
              required
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-ink-700">Upload placeholder</label>
            <Input type="file" accept="image/*,video/*" className="h-auto p-2 file:mr-3 file:rounded-lg file:border-0 file:bg-brand-100 file:px-3 file:py-2 file:text-brand-800" />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-ink-700">Description</label>
            <Textarea
              rows={3}
              value={form.description}
              onChange={(event) => setForm((prev) => ({ ...prev, description: event.target.value }))}
              placeholder="Enter a concise topic description"
              required
            />
          </div>

          {hasMedia && (
            <div className="rounded-xl border border-slate-200 bg-surface-muted p-3">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-500">Media Preview</p>
              <MediaPreview
                type={form.mediaType}
                url={form.mediaUrl}
                className="h-48 w-full"
              />
            </div>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="ghost" onClick={() => setIsAddModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Add Topic</Button>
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
          <Button type="button" variant="ghost" onClick={() => setTopicToDelete(null)}>
            Cancel
          </Button>
          <Button type="button" variant="danger" onClick={confirmDelete}>
            Delete Topic
          </Button>
        </div>
      </Modal>
    </div>
  );
}

export default TopicsPage;
