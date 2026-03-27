import { useMemo, useState } from 'react';
import { Badge, Button, Card, EmptyState, Input, Modal, PageHeader, Select, Textarea } from '../../components/ui';
import { blogPostsData } from '../../data';

const initialPostForm = {
  title: '',
  slug: '',
  excerpt: '',
  coverImageUrl: '',
  contentFormat: 'html',
  content: '',
  author: 'Admin Team',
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

function BlogPostsPage() {
  const [posts, setPosts] = useState(blogPostsData);
  const [searchValue, setSearchValue] = useState('');
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [postToDelete, setPostToDelete] = useState(null);
  const [editingPost, setEditingPost] = useState(null);
  const [form, setForm] = useState(initialPostForm);

  const filteredPosts = useMemo(() => {
    const query = searchValue.trim().toLowerCase();
    if (!query) return posts;
    return posts.filter(
      (post) =>
        post.title.toLowerCase().includes(query) ||
        post.slug.toLowerCase().includes(query) ||
        post.author.toLowerCase().includes(query)
    );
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
      slug: post.slug,
      excerpt: post.excerpt,
      coverImageUrl: post.coverImageUrl,
      contentFormat: post.contentFormat,
      content: post.content,
      author: post.author,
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
        subtitle="Create and publish student-facing blog articles with HTML content or document-link uploads."
        actionLabel="Create Post"
        onAction={openCreatePostModal}
      />

      <div className="mb-5 grid gap-4 md:grid-cols-3">
        <Card className="bg-gradient-to-br from-brand-50 to-white">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">Total Posts</p>
          <p className="mt-2 text-3xl font-extrabold text-ink-900">{postStats.total}</p>
        </Card>
        <Card className="bg-gradient-to-br from-emerald-50 to-white">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">Published</p>
          <p className="mt-2 text-3xl font-extrabold text-emerald-700">{postStats.published}</p>
        </Card>
        <Card className="bg-gradient-to-br from-amber-50 to-white">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">Drafts</p>
          <p className="mt-2 text-3xl font-extrabold text-amber-700">{postStats.drafts}</p>
        </Card>
      </div>

      <Card className="mb-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-ink-900">Content Library</p>
            <p className="text-xs text-ink-500">Manage all static blog entries from this panel</p>
          </div>
          <Input
            value={searchValue}
            onChange={(event) => setSearchValue(event.target.value)}
            placeholder="Search by title, slug, or author"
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
              className="overflow-hidden p-0"
              action={
                <div className="inline-flex items-center gap-2 p-4">
                  <button
                    type="button"
                    onClick={() => openEditPostModal(post)}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-100 hover:text-ink-900"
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
              <div className="relative h-36 w-full overflow-hidden">
                <img src={post.coverImageUrl} alt={post.title} className="h-full w-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-900/75 via-slate-900/20 to-transparent" />
                <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between">
                  <Badge tone={post.status === 'published' ? 'success' : 'warning'}>{post.status}</Badge>
                  <Badge tone="brand" className="uppercase">
                    {post.contentFormat}
                  </Badge>
                </div>
              </div>

              <div className="p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">{post.slug}</p>
                <h3 className="mt-1 text-lg font-bold text-ink-900">{post.title}</h3>
                <p className="mt-2 text-sm text-ink-600">{post.excerpt}</p>
                <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-ink-500">
                  <span>By {post.author}</span>
                  <span>-</span>
                  <span>Updated {post.updatedAt}</span>
                  {post.publishedAt && (
                    <>
                      <span>-</span>
                      <span>Published {post.publishedAt}</span>
                    </>
                  )}
                </div>

                <div className="mt-4 flex items-center gap-2">
                  <Button type="button" size="sm" onClick={() => togglePublish(post.id)}>
                    {post.status === 'published' ? 'Move to Draft' : 'Publish Post'}
                  </Button>
                  <Button type="button" variant="outline" size="sm" onClick={() => openEditPostModal(post)}>
                    Open Editor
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
              <label className="mb-1 block text-sm font-medium text-ink-700">Post title</label>
              <Input
                value={form.title}
                onChange={(event) => setForm((prev) => ({ ...prev, title: event.target.value }))}
                placeholder="Enter post headline"
                required
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-ink-700">Slug</label>
              <Input
                value={form.slug}
                onChange={(event) => setForm((prev) => ({ ...prev, slug: event.target.value }))}
                placeholder="example-post-slug"
                required
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-ink-700">Author</label>
              <Input
                value={form.author}
                onChange={(event) => setForm((prev) => ({ ...prev, author: event.target.value }))}
                placeholder="Content author"
                required
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-ink-700">Status</label>
              <Select
                value={form.status}
                onChange={(event) => setForm((prev) => ({ ...prev, status: event.target.value }))}
              >
                <option value="draft">Draft</option>
                <option value="published">Published</option>
              </Select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-ink-700">Excerpt</label>
            <Textarea
              rows={3}
              value={form.excerpt}
              onChange={(event) => setForm((prev) => ({ ...prev, excerpt: event.target.value }))}
              placeholder="Short summary for students"
              required
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-ink-700">Cover image URL</label>
            <Input
              value={form.coverImageUrl}
              onChange={(event) => setForm((prev) => ({ ...prev, coverImageUrl: event.target.value }))}
              placeholder="https://..."
              required
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-ink-700">Upload format</label>
              <Select
                value={form.contentFormat}
                onChange={(event) => setForm((prev) => ({ ...prev, contentFormat: event.target.value }))}
              >
                <option value="html">HTML Content</option>
                <option value="document">Document URL</option>
              </Select>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-ink-700">Document upload placeholder</label>
              <Input type="file" accept=".pdf,.doc,.docx,.html,text/html" className="h-auto p-2" />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-ink-700">
              {form.contentFormat === 'html' ? 'HTML body' : 'Document URL'}
            </label>
            <Textarea
              rows={8}
              value={form.content}
              onChange={(event) => setForm((prev) => ({ ...prev, content: event.target.value }))}
              placeholder={
                form.contentFormat === 'html'
                  ? '<h2>Post heading</h2><p>Content body...</p>'
                  : 'https://cdn.your-domain.com/student-post.pdf'
              }
              required
            />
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
