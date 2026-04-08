import { prisma } from '../../../lib/prisma';

const formatDate = (value) => (value instanceof Date ? value.toISOString().slice(0, 10) : '');

const mapTopic = (topic) => ({
  id: topic.id,
  title: topic.title,
  description: topic.description,
  mediaType: topic.mediaType,
  mediaUrl: topic.mediaUrl,
  mediaItems: Array.isArray(topic.mediaItems) ? topic.mediaItems : [],
  videosAdded: Number(topic.videosAdded || 0),
  createdAt: formatDate(topic.createdAt),
  updatedAt: formatDate(topic.updatedAt)
});

const validateTopicPayload = ({ title, description, mediaType, mediaUrl }) => {
  const fieldErrors = {};

  const safeTitle = String(title || '').trim();
  const safeDescription = String(description || '').trim();
  const safeMediaType = String(mediaType || '').trim().toLowerCase();
  const safeMediaUrl = String(mediaUrl || '').trim();

  if (!safeTitle) fieldErrors.title = 'Topic title is required.';
  else if (safeTitle.length < 3 || safeTitle.length > 120) fieldErrors.title = 'Topic title should be 3-120 characters.';

  if (!safeDescription) fieldErrors.description = 'Description is required.';
  else if (safeDescription.length < 10 || safeDescription.length > 500) {
    fieldErrors.description = 'Description should be 10-500 characters.';
  }

  if (!safeMediaType) fieldErrors.mediaType = 'Image / Video is required.';
  else if (!['image', 'video'].includes(safeMediaType)) {
    fieldErrors.mediaType = 'Media type must be image or video.';
  }

  if (!safeMediaUrl) {
    fieldErrors.mediaUrl = 'Media URL is required.';
  } else {
    try {
      const parsed = new URL(safeMediaUrl);
      if (!['http:', 'https:'].includes(parsed.protocol)) {
        fieldErrors.mediaUrl = 'Please enter a valid media URL.';
      }
    } catch (_error) {
      fieldErrors.mediaUrl = 'Please enter a valid media URL.';
    }
  }

  return {
    ok: Object.keys(fieldErrors).length === 0,
    fieldErrors,
    payload: {
      title: safeTitle,
      description: safeDescription,
      mediaType: safeMediaType,
      mediaUrl: safeMediaUrl
    }
  };
};

const buildMediaItems = ({ mediaType, mediaUrl, existingMediaItems = [] }) => {
  if (Array.isArray(existingMediaItems) && existingMediaItems.length > 0) {
    return existingMediaItems.map((item, index) =>
      index === 0
        ? {
            id: String(item?.id || `MED-${Date.now()}`),
            type: mediaType,
            url: mediaUrl
          }
        : item
    );
  }

  return [
    {
      id: `MED-${Date.now()}`,
      type: mediaType,
      url: mediaUrl
    }
  ];
};

const countVideos = (mediaItems) => mediaItems.filter((item) => String(item?.type || '').toLowerCase() === 'video').length;

export const listTopicsForAdmin = async ({ query = '', page = 1, pageSize = 10 } = {}) => {
  const safeQuery = String(query || '').trim();
  const safePage = Number.isFinite(Number(page)) ? Math.max(1, Number(page)) : 1;
  const safePageSize = Number.isFinite(Number(pageSize)) ? Math.min(100, Math.max(1, Number(pageSize))) : 10;

  const where = safeQuery
    ? {
        OR: [
          { title: { contains: safeQuery, mode: 'insensitive' } },
          { description: { contains: safeQuery, mode: 'insensitive' } },
          { mediaType: { contains: safeQuery, mode: 'insensitive' } }
        ]
      }
    : {};

  const [items, totalItems] = await Promise.all([
    prisma.topic.findMany({
      where,
      orderBy: [{ updatedAt: 'desc' }, { createdAt: 'desc' }],
      skip: (safePage - 1) * safePageSize,
      take: safePageSize
    }),
    prisma.topic.count({ where })
  ]);

  return {
    ok: true,
    items: items.map(mapTopic),
    pagination: {
      page: safePage,
      pageSize: safePageSize,
      totalItems,
      totalPages: Math.max(1, Math.ceil(totalItems / safePageSize))
    }
  };
};

export const getTopicDetailForAdmin = async ({ topicId }) => {
  const safeTopicId = String(topicId || '').trim();
  if (!safeTopicId) {
    return { ok: false, status: 400, error: 'Invalid topic id.' };
  }

  const topic = await prisma.topic.findUnique({ where: { id: safeTopicId } });
  if (!topic) {
    return { ok: false, status: 404, error: 'Topic not found.' };
  }

  return {
    ok: true,
    topic: mapTopic(topic)
  };
};

export const createTopicForAdmin = async (payload) => {
  const validation = validateTopicPayload(payload || {});
  if (!validation.ok) {
    return { ok: false, status: 400, error: 'Please fix the highlighted fields.', fieldErrors: validation.fieldErrors };
  }

  const mediaItems = buildMediaItems({
    mediaType: validation.payload.mediaType,
    mediaUrl: validation.payload.mediaUrl
  });

  const created = await prisma.topic.create({
    data: {
      ...validation.payload,
      mediaItems,
      videosAdded: countVideos(mediaItems)
    }
  });

  return {
    ok: true,
    item: mapTopic(created),
    message: 'Topic added successfully.'
  };
};

export const updateTopicForAdmin = async ({ topicId, payload }) => {
  const safeTopicId = String(topicId || '').trim();
  if (!safeTopicId) {
    return { ok: false, status: 400, error: 'Invalid topic id.' };
  }

  const existing = await prisma.topic.findUnique({ where: { id: safeTopicId } });
  if (!existing) {
    return { ok: false, status: 404, error: 'Topic not found.' };
  }

  const validation = validateTopicPayload(payload || {});
  if (!validation.ok) {
    return { ok: false, status: 400, error: 'Please fix the highlighted fields.', fieldErrors: validation.fieldErrors };
  }

  const mediaItems = buildMediaItems({
    mediaType: validation.payload.mediaType,
    mediaUrl: validation.payload.mediaUrl,
    existingMediaItems: Array.isArray(existing.mediaItems) ? existing.mediaItems : []
  });

  const updated = await prisma.topic.update({
    where: { id: safeTopicId },
    data: {
      ...validation.payload,
      mediaItems,
      videosAdded: countVideos(mediaItems)
    }
  });

  return {
    ok: true,
    item: mapTopic(updated),
    message: 'Topic updated successfully.'
  };
};

export const deleteTopicForAdmin = async ({ topicId }) => {
  const safeTopicId = String(topicId || '').trim();
  if (!safeTopicId) {
    return { ok: false, status: 400, error: 'Invalid topic id.' };
  }

  try {
    await prisma.topic.delete({ where: { id: safeTopicId } });
    return {
      ok: true,
      message: 'Topic deleted successfully.'
    };
  } catch (error) {
    if (error?.code === 'P2025') {
      return { ok: false, status: 404, error: 'Topic not found.' };
    }
    throw error;
  }
};
