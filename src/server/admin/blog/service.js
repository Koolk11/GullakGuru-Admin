import { prisma } from '../../../lib/prisma';

const formatDate = (value) => (value instanceof Date ? value.toISOString().slice(0, 10) : '');

const mapBlogPost = (post) => ({
  id: post.id,
  title: post.title,
  author: post.author,
  googleDocUrl: post.googleDocUrl,
  summary: post.summary,
  tags: post.tags,
  status: post.status === 'PUBLISHED' ? 'published' : 'draft',
  createdAt: formatDate(post.createdAt),
  updatedAt: formatDate(post.updatedAt),
  publishedAt: formatDate(post.publishedAt)
});

const buildStatusValue = (status) => {
  const safeStatus = String(status || '').trim().toLowerCase();
  if (safeStatus === 'published') return 'PUBLISHED';
  return 'DRAFT';
};

const validateBlogPostPayload = ({ title, author, googleDocUrl, summary, tags, status }) => {
  const fieldErrors = {};

  const safeTitle = String(title || '').trim();
  const safeAuthor = String(author || '').trim();
  const safeGoogleDocUrl = String(googleDocUrl || '').trim();
  const safeSummary = String(summary || '').trim();
  const safeTags = String(tags || '').trim();
  const safeStatus = buildStatusValue(status);

  if (!safeTitle) fieldErrors.title = 'Blog title is required.';
  else if (safeTitle.length < 5 || safeTitle.length > 140) fieldErrors.title = 'Blog title should be 5-140 characters.';

  if (!safeAuthor) fieldErrors.author = 'Author name is required.';
  else if (safeAuthor.length < 2 || safeAuthor.length > 80) fieldErrors.author = 'Author name should be 2-80 characters.';

  if (!safeGoogleDocUrl) {
    fieldErrors.googleDocUrl = 'Google Docs link is required.';
  } else {
    try {
      const parsed = new URL(safeGoogleDocUrl);
      if (parsed.protocol !== 'https:' || !parsed.hostname.includes('docs.google.com')) {
        fieldErrors.googleDocUrl = 'Please enter a valid Google Docs URL.';
      }
    } catch (_error) {
      fieldErrors.googleDocUrl = 'Please enter a valid Google Docs URL.';
    }
  }

  if (!safeSummary) fieldErrors.summary = 'Short summary is required.';
  else if (safeSummary.length < 10 || safeSummary.length > 500) fieldErrors.summary = 'Summary should be 10-500 characters.';

  if (!safeTags) fieldErrors.tags = 'Category/tags are required.';
  else if (safeTags.length < 2 || safeTags.length > 200) fieldErrors.tags = 'Category/tags should be 2-200 characters.';

  return {
    ok: Object.keys(fieldErrors).length === 0,
    fieldErrors,
    payload: {
      title: safeTitle,
      author: safeAuthor,
      googleDocUrl: safeGoogleDocUrl,
      summary: safeSummary,
      tags: safeTags,
      status: safeStatus
    }
  };
};

const syncPublishedSnapshot = async (tx, post) => {
  if (post.status === 'PUBLISHED') {
    await tx.blogPostPublished.upsert({
      where: { sourcePostId: post.id },
      update: {
        title: post.title,
        author: post.author,
        googleDocUrl: post.googleDocUrl,
        summary: post.summary,
        tags: post.tags,
        publishedAt: post.publishedAt || new Date()
      },
      create: {
        sourcePostId: post.id,
        title: post.title,
        author: post.author,
        googleDocUrl: post.googleDocUrl,
        summary: post.summary,
        tags: post.tags,
        publishedAt: post.publishedAt || new Date()
      }
    });
    return;
  }

  await tx.blogPostPublished.deleteMany({ where: { sourcePostId: post.id } });
};

export const listBlogPostsForAdmin = async ({ query = '', page = 1, pageSize = 12 } = {}) => {
  const safeQuery = String(query || '').trim();
  const safePage = Number.isFinite(Number(page)) ? Math.max(1, Number(page)) : 1;
  const safePageSize = Number.isFinite(Number(pageSize)) ? Math.min(50, Math.max(1, Number(pageSize))) : 12;

  const where = safeQuery
    ? {
        OR: [
          { title: { contains: safeQuery, mode: 'insensitive' } },
          { author: { contains: safeQuery, mode: 'insensitive' } },
          { tags: { contains: safeQuery, mode: 'insensitive' } }
        ]
      }
    : {};

  const [items, totalItems, statusCounts] = await Promise.all([
    prisma.blogPost.findMany({
      where,
      orderBy: [{ updatedAt: 'desc' }, { createdAt: 'desc' }],
      skip: (safePage - 1) * safePageSize,
      take: safePageSize
    }),
    prisma.blogPost.count({ where }),
    prisma.blogPost.groupBy({
      by: ['status'],
      _count: { _all: true }
    })
  ]);

  const countByStatus = statusCounts.reduce(
    (accumulator, entry) => {
      if (entry.status === 'PUBLISHED') accumulator.published = entry._count._all;
      if (entry.status === 'DRAFT') accumulator.drafts = entry._count._all;
      return accumulator;
    },
    { published: 0, drafts: 0 }
  );

  return {
    ok: true,
    items: items.map(mapBlogPost),
    pagination: {
      page: safePage,
      pageSize: safePageSize,
      totalItems,
      totalPages: Math.max(1, Math.ceil(totalItems / safePageSize))
    },
    stats: {
      total: countByStatus.published + countByStatus.drafts,
      published: countByStatus.published,
      drafts: countByStatus.drafts
    }
  };
};

export const createBlogPostForAdmin = async (payload) => {
  const validation = validateBlogPostPayload(payload || {});
  if (!validation.ok) {
    return { ok: false, status: 400, error: 'Please fix the highlighted fields.', fieldErrors: validation.fieldErrors };
  }

  const publishedAt = validation.payload.status === 'PUBLISHED' ? new Date() : null;

  const created = await prisma.$transaction(async (tx) => {
    const post = await tx.blogPost.create({
      data: {
        ...validation.payload,
        publishedAt
      }
    });

    await syncPublishedSnapshot(tx, post);
    return post;
  });

  return {
    ok: true,
    item: mapBlogPost(created),
    message: 'Blog post created successfully.'
  };
};

export const updateBlogPostForAdmin = async ({ postId, payload }) => {
  const safePostId = String(postId || '').trim();
  if (!safePostId) {
    return { ok: false, status: 400, error: 'Invalid blog post id.' };
  }

  const existing = await prisma.blogPost.findUnique({ where: { id: safePostId } });
  if (!existing) {
    return { ok: false, status: 404, error: 'Blog post not found.' };
  }

  const validation = validateBlogPostPayload(payload || {});
  if (!validation.ok) {
    return { ok: false, status: 400, error: 'Please fix the highlighted fields.', fieldErrors: validation.fieldErrors };
  }

  const nextPublishedAt =
    validation.payload.status === 'PUBLISHED' ? existing.publishedAt || new Date() : null;

  const updated = await prisma.$transaction(async (tx) => {
    const post = await tx.blogPost.update({
      where: { id: safePostId },
      data: {
        ...validation.payload,
        publishedAt: nextPublishedAt
      }
    });

    await syncPublishedSnapshot(tx, post);
    return post;
  });

  return {
    ok: true,
    item: mapBlogPost(updated),
    message: 'Blog post updated successfully.'
  };
};

export const deleteBlogPostForAdmin = async ({ postId }) => {
  const safePostId = String(postId || '').trim();
  if (!safePostId) {
    return { ok: false, status: 400, error: 'Invalid blog post id.' };
  }

  try {
    await prisma.$transaction(async (tx) => {
      await tx.blogPostPublished.deleteMany({ where: { sourcePostId: safePostId } });
      await tx.blogPost.delete({ where: { id: safePostId } });
    });

    return { ok: true, message: 'Blog post deleted successfully.' };
  } catch (error) {
    if (error?.code === 'P2025') {
      return { ok: false, status: 404, error: 'Blog post not found.' };
    }
    throw error;
  }
};

export const setBlogPostStatusForAdmin = async ({ postId, status }) => {
  const safePostId = String(postId || '').trim();
  if (!safePostId) {
    return { ok: false, status: 400, error: 'Invalid blog post id.' };
  }

  const safeStatus = String(status || '').trim().toLowerCase();
  if (!['draft', 'published'].includes(safeStatus)) {
    return { ok: false, status: 400, error: 'Invalid status. Use draft or published.' };
  }

  const existing = await prisma.blogPost.findUnique({ where: { id: safePostId } });
  if (!existing) {
    return { ok: false, status: 404, error: 'Blog post not found.' };
  }

  const nextStatus = safeStatus === 'published' ? 'PUBLISHED' : 'DRAFT';
  const nextPublishedAt = nextStatus === 'PUBLISHED' ? existing.publishedAt || new Date() : null;

  const updated = await prisma.$transaction(async (tx) => {
    const post = await tx.blogPost.update({
      where: { id: safePostId },
      data: {
        status: nextStatus,
        publishedAt: nextPublishedAt
      }
    });

    await syncPublishedSnapshot(tx, post);
    return post;
  });

  return {
    ok: true,
    item: mapBlogPost(updated),
    message: nextStatus === 'PUBLISHED' ? 'Blog post published successfully.' : 'Blog post moved to draft successfully.'
  };
};

export const getBlogPostDocForAdmin = async ({ postId }) => {
  const safePostId = String(postId || '').trim();
  if (!safePostId) {
    return { ok: false, status: 400, error: 'Invalid blog post id.' };
  }

  const post = await prisma.blogPost.findUnique({
    where: { id: safePostId },
    select: { googleDocUrl: true }
  });

  if (!post) {
    return { ok: false, status: 404, error: 'Blog post not found.' };
  }

  return {
    ok: true,
    docUrl: post.googleDocUrl,
    message: 'Document link loaded successfully.'
  };
};

export const getPublishedBlogPostsForWeb = async () => {
  const posts = await prisma.blogPostPublished.findMany({
    orderBy: [{ publishedAt: 'desc' }, { updatedAt: 'desc' }]
  });

  return {
    ok: true,
    items: posts.map((item) => ({
      id: item.id,
      title: item.title,
      author: item.author,
      googleDocUrl: item.googleDocUrl,
      summary: item.summary,
      tags: item.tags,
      publishedAt: formatDate(item.publishedAt)
    }))
  };
};
