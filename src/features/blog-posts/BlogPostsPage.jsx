import { useMemo, useState } from 'react';
import { Badge, Button, Card, EmptyState, Input, Modal, PageHeader, Select, Textarea } from '../../components/ui';
import { blogPostsData } from '../../data';

const initialPostForm = {
  title: '',
  author: 'Admin Team',
  googleDocUrl: '',
  summary: '',
  tags: '',
  status: 'draft'
};

const formatDate = () => new Date().toISOString().slice(0, 10);

const createIdAllocator = (existingItems, prefix) => {
  const largest = existingItems.reduce((maxValue, item) => {
    const match = String(item.id).match(/\d+$/);
    if (!match) return maxValue;
    return Math.max(maxValue, Number(match[0]));
  }, 0);

  let nextNumber = largest + 1;
  return () => {
    const id = `${prefix}${String(nextNumber).padStart(3, '0')}`;
    nextNumber += 1;
    return id;
  };
};

const normalizePost = (post) => ({
  id: post.id,
  title: post.title || '',
  author: post.author || 'Admin Team',
  googleDocUrl: post.googleDocUrl || (post.contentFormat === 'document' ? post.content : '') || '',
  summary: post.summary || post.excerpt || '',
  tags: post.tags || post.categoryTags || 'General',
  status: post.status || 'draft',
  createdAt: post.createdAt || formatDate(),
  updatedAt: post.updatedAt || formatDate(),
  publishedAt: post.publishedAt || ''
});

const parseTags = (tagString) =>
  tagString
    .split(',')
    .map((tag) => tag.trim())
    .filter(Boolean)
    .slice(0, 4);

function BlogPostsPage() {
  const [posts, setPosts] = useState(() => blogPostsData.map(normalizePost));
  const [searchValue, setSearchValue] = useState('');
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [postToDelete, setPostToDelete] = useState(null);
  const [editingPost, setEditingPost] = useState(null);
  const [form, setForm] = useState(initialPostForm);

  const filteredPosts = useMemo(() => {
    const query = searchValue.trim().toLowerCase();
    if (!query) return posts;

    return posts.filter((post) => {
      const searchable = `${post.title} ${post.author} ${post.tags}`.toLowerCase();
      return searchable.includes(query);
    });
  }, [posts, searchValue]);

  const postStats = useMemo(
    () => ({
      total: posts.length,
      published: posts.filter((post) => post.status === 'published').length,
      drafts: posts.filter((post) => post.status === 'draft').length
    }),
    [posts]
  );

  const closeEditor = () => {
    setIsEditorOpen(false);
    setEditingPost(null);
    setForm(initialPostForm);
  };

  const openCreatePostModal = () => {
    setEditingPost(null);
    setForm(initialPostForm);
    setIsEditorOpen(true);
  };

  const openEditPostModal = (post) => {
    setEditingPost(post);
    setForm({
      title: post.title,
      author: post.author,
      googleDocUrl: post.googleDocUrl,
      summary: post.summary,
      tags: post.tags,
      status: post.status
    });
    setIsEditorOpen(true);
  };

  const savePost = (event) => {
    event.preventDefault();
    const today = formatDate();

    if (editingPost) {
      setPosts((prev) =>
        prev.map((post) => {
          if (post.id !== editingPost.id) return post;
          return {
            ...post,
            ...form,
            updatedAt: today,
            publishedAt: form.status === 'published' ? post.publishedAt || today : ''
          };
        })
      );
      closeEditor();
      return;
    }

    const nextPostId = createIdAllocator(posts, 'BLOG-');
    const newPost = {
      id: nextPostId(),
      ...form,
      createdAt: today,
      updatedAt: today,
      publishedAt: form.status === 'published' ? today : ''
    };

    setPosts((prev) => [newPost, ...prev]);
    closeEditor();
  };

  const togglePublish = (postId) => {
    const today = formatDate();

    setPosts((prev) =>
      prev.map((post) => {
        if (post.id !== postId) return post;

        const nextStatus = post.status === 'published' ? 'draft' : 'published';
        return {
          ...post,
          status: nextStatus,
          updatedAt: today,
          publishedAt: nextStatus === 'published' ? post.publishedAt || today : ''
        };
      })
    );
  };

  const confirmDelete = () => {
    if (!postToDelete) return;
    setPosts((prev) => prev.filter((post) => post.id !== postToDelete.id));
    setPostToDelete(null);
  };

  return (
    <div>
      <PageHeader
        title="Blog Posts"
        subtitle="Build student blog entries with a simple Google Docs workflow for faster publishing."
        actionLabel="Create Post"
        onAction={openCreatePostModal}
      />

      <div className="mb-6 grid gap-4 md:grid-cols-3">
        <Card className="bg-gradient-to-br from-brand-50 to-white">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">Total Posts</p>
          <p className="mt-2 text-3xl font-extrabold text-brand-700">{postStats.total}</p>
        </Card>
        <Card className="border-0 bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-soft">
          <p className="text-xs font-semibold uppercase tracking-wide text-emerald-100">Published</p>
          <p className="mt-2 text-3xl font-extrabold">{postStats.published}</p>
        </Card>
        <Card className="bg-gradient-to-br from-brand-50 to-white">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">Drafts</p>
          <p className="mt-2 text-3xl font-extrabold text-brand-700">{postStats.drafts}</p>
        </Card>
      </div>

      <Card className="mb-6 border-slate-200 bg-white/90 shadow-card">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-ink-900">Google Docs Publishing Desk</p>
            <p className="text-xs text-ink-500">Manage blog title, author, docs link, summary, tags, and status in one flow</p>
          </div>
          <Input
            value={searchValue}
            onChange={(event) => setSearchValue(event.target.value)}
            placeholder="Search by title, author, or tags"
            className="sm:w-80"
          />
        </div>
      </Card>

      {!filteredPosts.length ? (
        <EmptyState
          title="No blog posts found"
          description="Create a new post to publish student-friendly announcements, guides, and updates."
          actionLabel="Create Post"
          onAction={openCreatePostModal}
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {filteredPosts.map((post) => (
            <Card
              key={post.id}
              className="border-0 bg-gradient-to-br from-white via-cyan-50/40 to-blue-50/60 shadow-soft ring-1 ring-cyan-100"
              action={
                <div className="inline-flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEditPostModal(post)}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-100 hover:text-ink-900"
                    title="Edit post"
                    aria-label={`Edit ${post.title}`}
                  >
                    <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
                      <path d="M3 17.25V21h3.75l11-11-3.75-3.75-11 11zM20.71 7.04a1 1 0 0 0 0-1.41L18.37 3.29a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPostToDelete(post)}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-red-200 bg-red-50 text-red-600 transition hover:bg-red-100"
                    title="Delete post"
                    aria-label={`Delete ${post.title}`}
                  >
                    <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
                      <path d="M9 3h6l1 2h4v2H4V5h4l1-2zm-2 6h2v9H7V9zm4 0h2v9h-2V9zm4 0h2v9h-2V9z" />
                    </svg>
                  </button>
                </div>
              }
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-lg font-extrabold leading-snug text-ink-900">{post.title}</h3>
                  <Badge tone={post.status === 'published' ? 'success' : 'warning'}>{post.status}</Badge>
                </div>

                <p className="text-sm text-ink-700">{post.summary}</p>

                <div className="flex flex-wrap gap-2">
                  {parseTags(post.tags).map((tag) => (
                    <span
                      key={`${post.id}-${tag}`}
                      className="inline-flex items-center rounded-full bg-white px-3 py-1 text-xs font-semibold text-cyan-700 ring-1 ring-cyan-200"
                    >
                      {tag}
                    </span>
                  ))}
                </div>

                <div className="rounded-xl bg-white/90 p-3 text-xs text-ink-600 ring-1 ring-slate-200">
                  <p>
                    <span className="font-semibold text-ink-800">Author:</span> {post.author}
                  </p>
                  <p className="mt-1 break-all">
                    <span className="font-semibold text-ink-800">Google Doc:</span> {post.googleDocUrl}
                  </p>
                  <p className="mt-1">
                    <span className="font-semibold text-ink-800">Updated:</span> {post.updatedAt}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <Button type="button" size="sm" onClick={() => togglePublish(post.id)}>
                    {post.status === 'published' ? 'Move to Draft' : 'Publish Post'}
                  </Button>
                  <Button type="button" variant="outline" size="sm" onClick={() => openEditPostModal(post)}>
                    Edit Post
                  </Button>
                  <Button type="button" variant="ghost" size="sm" onClick={() => window.open(post.googleDocUrl, '_blank')}>
                    Open Doc
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={isEditorOpen}
        title={editingPost ? 'Edit Blog Post' : 'Create Blog Post'}
        onClose={closeEditor}
        className="max-w-3xl"
      >
        <form className="space-y-4" onSubmit={savePost}>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-ink-700">Blog title</label>
              <Input
                value={form.title}
                onChange={(event) => setForm((prev) => ({ ...prev, title: event.target.value }))}
                placeholder="Enter blog title"
                required
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-ink-700">Author name</label>
              <Input
                value={form.author}
                onChange={(event) => setForm((prev) => ({ ...prev, author: event.target.value }))}
                placeholder="Enter author name"
                required
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-ink-700">Google Docs link</label>
            <Input
              type="url"
              value={form.googleDocUrl}
              onChange={(event) => setForm((prev) => ({ ...prev, googleDocUrl: event.target.value }))}
              placeholder="https://docs.google.com/document/..."
              required
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-ink-700">Short summary</label>
            <Textarea
              rows={4}
              value={form.summary}
              onChange={(event) => setForm((prev) => ({ ...prev, summary: event.target.value }))}
              placeholder="Write a short summary for students"
              required
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-ink-700">Category/tags</label>
              <Input
                value={form.tags}
                onChange={(event) => setForm((prev) => ({ ...prev, tags: event.target.value }))}
                placeholder="Math, Exam Tips, Grade 8"
                required
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-ink-700">Publish status</label>
              <Select
                value={form.status}
                onChange={(event) => setForm((prev) => ({ ...prev, status: event.target.value }))}
              >
                <option value="draft">Draft</option>
                <option value="published">Published</option>
              </Select>
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={closeEditor}>
              Cancel
            </Button>
            <Button type="submit">{editingPost ? 'Save Changes' : 'Create Post'}</Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(postToDelete)}
        title="Delete Blog Post"
        onClose={() => setPostToDelete(null)}
        className="max-w-md"
      >
        <p className="text-sm text-ink-600">
          Delete <span className="font-semibold text-ink-900">{postToDelete?.title}</span>? This will remove it from
          the student-facing blog page.
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={() => setPostToDelete(null)}>
            Cancel
          </Button>
          <Button type="button" variant="danger" onClick={confirmDelete}>
            Delete Post
          </Button>
        </div>
      </Modal>
    </div>
  );
}

export default BlogPostsPage;
