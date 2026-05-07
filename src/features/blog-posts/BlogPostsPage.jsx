import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { Badge, Button, Card, EmptyState, Input, Modal, PageHeader, PageLoader, Select, Textarea } from '../../components/ui';
import {
  createAdminBlogPost,
  deleteAdminBlogPost,
  fetchAdminBlogPosts,
  getAdminBlogPostDoc,
  setAdminBlogPostPublishStatus,
  updateAdminBlogPost
} from '../../services/blogPostsApi';

const initialPostForm = {
  title: '',
  author: 'Admin Team',
  googleDocUrl: '',
  summary: '',
  tags: '',
  status: 'draft'
};

const validatePostForm = (form) => {
  const fieldErrors = {};

  const title = String(form.title || '').trim();
  const author = String(form.author || '').trim();
  const googleDocUrl = String(form.googleDocUrl || '').trim();
  const summary = String(form.summary || '').trim();
  const tags = String(form.tags || '').trim();

  if (!title) fieldErrors.title = 'Blog title is required.';
  else if (title.length < 5 || title.length > 140) fieldErrors.title = 'Blog title should be 5-140 characters.';

  if (!author) fieldErrors.author = 'Author name is required.';
  else if (author.length < 2 || author.length > 80) fieldErrors.author = 'Author name should be 2-80 characters.';

  if (!googleDocUrl) {
    fieldErrors.googleDocUrl = 'Google Docs link is required.';
  } else {
    try {
      const parsed = new URL(googleDocUrl);
      if (parsed.protocol !== 'https:' || !parsed.hostname.includes('docs.google.com')) {
        fieldErrors.googleDocUrl = 'Please enter a valid Google Docs URL.';
      }
    } catch (_error) {
      fieldErrors.googleDocUrl = 'Please enter a valid Google Docs URL.';
    }
  }

  if (!summary) fieldErrors.summary = 'Short summary is required.';
  else if (summary.length < 10 || summary.length > 500) fieldErrors.summary = 'Summary should be 10-500 characters.';

  if (!tags) fieldErrors.tags = 'Category/tags are required.';
  else if (tags.length < 2 || tags.length > 200) fieldErrors.tags = 'Category/tags should be 2-200 characters.';

  return fieldErrors;
};

const parseTags = (tagString) =>
  String(tagString || '')
    .split(',')
    .map((tag) => tag.trim())
    .filter(Boolean)
    .slice(0, 4);

function BlogPostsPage() {
  const [posts, setPosts] = useState([]);
  const [postStats, setPostStats] = useState({ total: 0, published: 0, drafts: 0 });
  const [searchValue, setSearchValue] = useState('');
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [postToDelete, setPostToDelete] = useState(null);
  const [editingPost, setEditingPost] = useState(null);
  const [form, setForm] = useState(initialPostForm);
  const [fieldErrors, setFieldErrors] = useState({});

  const [isLoadingPosts, setIsLoadingPosts] = useState(true);
  const [isSubmittingPost, setIsSubmittingPost] = useState(false);
  const [isDeletingPost, setIsDeletingPost] = useState(false);
  const [statusLoadingPostId, setStatusLoadingPostId] = useState('');
  const [openDocLoadingPostId, setOpenDocLoadingPostId] = useState('');
  const hasInitializedSearch = useRef(false);

  const filteredPosts = useMemo(() => posts, [posts]);

  const loadPosts = useCallback(async ({ query = '', showLoader = false } = {}) => {
    if (showLoader) setIsLoadingPosts(true);

    try {
      const result = await fetchAdminBlogPosts({
        q: query,
        page: 1,
        pageSize: 50
      });

      setPosts(result.items || []);
      setPostStats(result.stats || { total: 0, published: 0, drafts: 0 });
    } catch (error) {
      toast.error(error.message || 'Unable to load blog posts.', { id: 'blog-posts-load-error' });
    } finally {
      if (showLoader) setIsLoadingPosts(false);
    }
  }, []);

  useEffect(() => {
    let isCancelled = false;

    const loadInitial = async () => {
      if (isCancelled) return;
      await loadPosts({ query: '', showLoader: true });
    };

    loadInitial();
    return () => {
      isCancelled = true;
    };
  }, [loadPosts]);

  useEffect(() => {
    if (!hasInitializedSearch.current) {
      hasInitializedSearch.current = true;
      return undefined;
    }

    const timer = setTimeout(() => {
      loadPosts({ query: searchValue, showLoader: false });
    }, 250);

    return () => clearTimeout(timer);
  }, [loadPosts, searchValue]);

  const closeEditor = () => {
    if (isSubmittingPost) return;
    setIsEditorOpen(false);
    setEditingPost(null);
    setForm(initialPostForm);
    setFieldErrors({});
  };

  const openCreatePostModal = () => {
    setEditingPost(null);
    setForm(initialPostForm);
    setFieldErrors({});
    setIsEditorOpen(true);
  };

  const openEditPostModal = (post) => {
    setEditingPost(post);
    setForm({
      title: post.title || '',
      author: post.author || '',
      googleDocUrl: post.googleDocUrl || '',
      summary: post.summary || '',
      tags: post.tags || '',
      status: post.status || 'draft'
    });
    setFieldErrors({});
    setIsEditorOpen(true);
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

  const savePost = async (event) => {
    event.preventDefault();

    const nextFieldErrors = validatePostForm(form);
    if (Object.keys(nextFieldErrors).length) {
      setFieldErrors(nextFieldErrors);
      return;
    }

    setIsSubmittingPost(true);
    setFieldErrors({});

    try {
      if (editingPost?.id) {
        const result = await updateAdminBlogPost({
          postId: editingPost.id,
          title: form.title,
          author: form.author,
          googleDocUrl: form.googleDocUrl,
          summary: form.summary,
          tags: form.tags,
          status: form.status
        });
        toast.success(result.message || 'Blog post updated successfully.');
      } else {
        const result = await createAdminBlogPost({
          title: form.title,
          author: form.author,
          googleDocUrl: form.googleDocUrl,
          summary: form.summary,
          tags: form.tags,
          status: form.status
        });
        toast.success(result.message || 'Blog post created successfully.');
      }

      closeEditor();
      await loadPosts({ query: searchValue, showLoader: false });
    } catch (error) {
      if (error?.fieldErrors && typeof error.fieldErrors === 'object') {
        setFieldErrors(error.fieldErrors);
      }
      toast.error(error.message || 'Unable to save blog post.');
    } finally {
      setIsSubmittingPost(false);
    }
  };

  const togglePublish = async (post) => {
    if (!post?.id) return;

    const nextStatus = post.status === 'published' ? 'draft' : 'published';
    setStatusLoadingPostId(post.id);

    try {
      const result = await setAdminBlogPostPublishStatus({
        postId: post.id,
        status: nextStatus
      });
      toast.success(result.message || 'Blog post status updated successfully.');
      await loadPosts({ query: searchValue, showLoader: false });
    } catch (error) {
      toast.error(error.message || 'Unable to update blog post status.');
    } finally {
      setStatusLoadingPostId('');
    }
  };

  const confirmDelete = async () => {
    if (!postToDelete?.id) return;

    setIsDeletingPost(true);
    try {
      const result = await deleteAdminBlogPost({ postId: postToDelete.id });
      toast.success(result.message || 'Blog post deleted successfully.');
      setPostToDelete(null);
      await loadPosts({ query: searchValue, showLoader: false });
    } catch (error) {
      toast.error(error.message || 'Unable to delete blog post.');
    } finally {
      setIsDeletingPost(false);
    }
  };

  const openDoc = async (post) => {
    if (!post?.id) return;

    setOpenDocLoadingPostId(post.id);
    try {
      const result = await getAdminBlogPostDoc({ postId: post.id });
      if (result.docUrl) {
        window.open(result.docUrl, '_blank', 'noopener,noreferrer');
      }
      toast.success(result.message || 'Document opened successfully.');
    } catch (error) {
      toast.error(error.message || 'Unable to open document right now.');
    } finally {
      setOpenDocLoadingPostId('');
    }
  };

  if (isLoadingPosts) {
    return <PageLoader label="Loading blog posts" />;
  }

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
                    aria-label={'Edit ' + post.title}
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
                    aria-label={'Delete ' + post.title}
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
                      key={post.id + '-' + tag}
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
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => togglePublish(post)}
                    disabled={statusLoadingPostId === post.id}
                  >
                    {statusLoadingPostId === post.id
                      ? 'Updating...'
                      : post.status === 'published'
                        ? 'Move to Draft'
                        : 'Publish Post'}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => openDoc(post)}
                    disabled={openDocLoadingPostId === post.id}
                  >
                    {openDocLoadingPostId === post.id ? 'Opening...' : 'Open Doc'}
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
        <form className="space-y-4" onSubmit={savePost} noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-ink-700">Blog title</label>
              <Input
                value={form.title}
                onChange={(event) => updateFormField('title', event.target.value)}
                placeholder="Enter blog title"
              />
              {fieldErrors.title ? <p className="mt-1 text-xs font-medium text-red-600">{fieldErrors.title}</p> : null}
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-ink-700">Author name</label>
              <Input
                value={form.author}
                onChange={(event) => updateFormField('author', event.target.value)}
                placeholder="Enter author name"
              />
              {fieldErrors.author ? <p className="mt-1 text-xs font-medium text-red-600">{fieldErrors.author}</p> : null}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-ink-700">Google Docs link</label>
            <Input
              type="url"
              value={form.googleDocUrl}
              onChange={(event) => updateFormField('googleDocUrl', event.target.value)}
              placeholder="https://docs.google.com/document/..."
            />
            {fieldErrors.googleDocUrl ? (
              <p className="mt-1 text-xs font-medium text-red-600">{fieldErrors.googleDocUrl}</p>
            ) : null}
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-ink-700">Short summary</label>
            <Textarea
              rows={4}
              value={form.summary}
              onChange={(event) => updateFormField('summary', event.target.value)}
              placeholder="Write a short summary for students"
            />
            {fieldErrors.summary ? <p className="mt-1 text-xs font-medium text-red-600">{fieldErrors.summary}</p> : null}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-ink-700">Category/tags</label>
              <Input
                value={form.tags}
                onChange={(event) => updateFormField('tags', event.target.value)}
                placeholder="Math, Exam Tips, Grade 8"
              />
              {fieldErrors.tags ? <p className="mt-1 text-xs font-medium text-red-600">{fieldErrors.tags}</p> : null}
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-ink-700">Publish status</label>
              <Select
                value={form.status}
                onChange={(event) => updateFormField('status', event.target.value)}
              >
                <option value="draft">Draft</option>
                <option value="published">Published</option>
              </Select>
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={closeEditor} disabled={isSubmittingPost}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmittingPost}>
              {isSubmittingPost ? 'Saving...' : editingPost ? 'Save Changes' : 'Create Post'}
            </Button>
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
          <Button type="button" variant="ghost" onClick={() => setPostToDelete(null)} disabled={isDeletingPost}>
            Cancel
          </Button>
          <Button type="button" variant="danger" onClick={confirmDelete} disabled={isDeletingPost}>
            {isDeletingPost ? 'Deleting...' : 'Delete Post'}
          </Button>
        </div>
      </Modal>
    </div>
  );
}

export default BlogPostsPage;
