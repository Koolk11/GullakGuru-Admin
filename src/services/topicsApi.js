import { AUTH_TOKEN_KEY } from '../features/auth/authStorage';
import { handleUnauthorizedResponse } from './sessionGuard';

class ApiError extends Error {
  constructor(message, fieldErrors = {}) {
    super(message);
    this.name = 'ApiError';
    this.fieldErrors = fieldErrors;
  }
}

const parseErrorBody = async (response) => {
  try {
    const body = await response.json();
    return {
      message: body?.error || body?.message || 'Request failed. Please try again.',
      fieldErrors: body?.fieldErrors || {}
    };
  } catch (_error) {
    return {
      message: 'Request failed. Please try again.',
      fieldErrors: {}
    };
  }
};

const getStoredAccessToken = () => {
  if (typeof window === 'undefined') return '';
  return localStorage.getItem(AUTH_TOKEN_KEY) || '';
};

const getAuthHeaders = () => {
  const token = getStoredAccessToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
};

export const fetchAdminTopics = async ({ q = '', page = 1, pageSize = 10 } = {}) => {
  const params = new URLSearchParams();
  if (q) params.set('q', q);
  params.set('page', String(page));
  params.set('pageSize', String(pageSize));

  const response = await fetch(`/api/admin/topics?${params.toString()}`, {
    method: 'GET',
    headers: {
      ...getAuthHeaders()
    }
  });

  if (!response.ok) {
    handleUnauthorizedResponse(response);
    const parsed = await parseErrorBody(response);
    throw new ApiError(parsed.message, parsed.fieldErrors);
  }

  const body = await response.json();
  return {
    ok: body?.ok === true,
    items: Array.isArray(body?.items) ? body.items : [],
    pagination: body?.pagination || { page, pageSize, totalItems: 0, totalPages: 1 }
  };
};

export const createAdminTopic = async ({ title, description, mediaType, mediaUrl }) => {
  const response = await fetch('/api/admin/topics', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders()
    },
    body: JSON.stringify({ title, description, mediaType, mediaUrl })
  });

  if (!response.ok) {
    handleUnauthorizedResponse(response);
    const parsed = await parseErrorBody(response);
    throw new ApiError(parsed.message, parsed.fieldErrors);
  }

  const body = await response.json();
  return {
    ok: body?.ok === true,
    item: body?.item || null,
    message: body?.message || 'Topic added successfully.'
  };
};

export const uploadAdminTopicMedia = async ({ mediaType, file }) => {
  if (!file) {
    throw new ApiError('Please upload a media file.');
  }

  const formData = new FormData();
  formData.append('mediaType', String(mediaType || ''));
  formData.append('media', file);

  const response = await fetch('/api/admin/topics/media-upload', {
    method: 'POST',
    headers: {
      ...getAuthHeaders()
    },
    body: formData
  });

  if (!response.ok) {
    handleUnauthorizedResponse(response);
    const parsed = await parseErrorBody(response);
    throw new ApiError(parsed.message, parsed.fieldErrors);
  }

  const body = await response.json();
  return {
    ok: body?.ok === true,
    mediaUrl: String(body?.mediaUrl || ''),
    message: body?.message || 'Media uploaded successfully.'
  };
};

export const updateAdminTopic = async ({ topicId, title, description, mediaType, mediaUrl }) => {
  const safeTopicId = String(topicId || '').trim();
  if (!safeTopicId) {
    throw new ApiError('Invalid topic id.');
  }

  const response = await fetch(`/api/admin/topics/${encodeURIComponent(safeTopicId)}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders()
    },
    body: JSON.stringify({ title, description, mediaType, mediaUrl })
  });

  if (!response.ok) {
    handleUnauthorizedResponse(response);
    const parsed = await parseErrorBody(response);
    throw new ApiError(parsed.message, parsed.fieldErrors);
  }

  const body = await response.json();
  return {
    ok: body?.ok === true,
    item: body?.item || null,
    message: body?.message || 'Topic updated successfully.'
  };
};

export const deleteAdminTopic = async ({ topicId }) => {
  const safeTopicId = String(topicId || '').trim();
  if (!safeTopicId) {
    throw new ApiError('Invalid topic id.');
  }

  const response = await fetch(`/api/admin/topics/${encodeURIComponent(safeTopicId)}`, {
    method: 'DELETE',
    headers: {
      ...getAuthHeaders()
    }
  });

  if (!response.ok) {
    handleUnauthorizedResponse(response);
    const parsed = await parseErrorBody(response);
    throw new ApiError(parsed.message, parsed.fieldErrors);
  }

  const body = await response.json();
  return {
    ok: body?.ok === true,
    message: body?.message || 'Topic deleted successfully.'
  };
};

export const fetchAdminTopicDetail = async ({ topicId }) => {
  const safeTopicId = String(topicId || '').trim();
  if (!safeTopicId) {
    throw new ApiError('Invalid topic id.');
  }

  const response = await fetch(`/api/admin/topics/${encodeURIComponent(safeTopicId)}`, {
    method: 'GET',
    headers: {
      ...getAuthHeaders()
    }
  });

  if (!response.ok) {
    handleUnauthorizedResponse(response);
    const parsed = await parseErrorBody(response);
    throw new ApiError(parsed.message, parsed.fieldErrors);
  }

  const body = await response.json();
  return {
    ok: body?.ok === true,
    topic: body?.topic || null,
    lessons: Array.isArray(body?.lessons) ? body.lessons : []
  };
};

export const fetchAdminTopicLessons = async ({ topicId }) => {
  const safeTopicId = String(topicId || '').trim();
  if (!safeTopicId) {
    throw new ApiError('Invalid topic id.');
  }

  const response = await fetch(`/api/admin/topics/${encodeURIComponent(safeTopicId)}/lessons`, {
    method: 'GET',
    headers: {
      ...getAuthHeaders()
    }
  });

  if (!response.ok) {
    handleUnauthorizedResponse(response);
    const parsed = await parseErrorBody(response);
    throw new ApiError(parsed.message, parsed.fieldErrors);
  }

  const body = await response.json();
  return {
    ok: body?.ok === true,
    items: Array.isArray(body?.items) ? body.items : []
  };
};

export const createAdminTopicLesson = async ({ topicId, title, description, mediaType, mediaUrl }) => {
  const safeTopicId = String(topicId || '').trim();
  if (!safeTopicId) {
    throw new ApiError('Invalid topic id.');
  }

  const response = await fetch(`/api/admin/topics/${encodeURIComponent(safeTopicId)}/lessons`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders()
    },
    body: JSON.stringify({ title, description, mediaType, mediaUrl })
  });

  if (!response.ok) {
    handleUnauthorizedResponse(response);
    const parsed = await parseErrorBody(response);
    throw new ApiError(parsed.message, parsed.fieldErrors);
  }

  const body = await response.json();
  return {
    ok: body?.ok === true,
    item: body?.item || null,
    message: body?.message || 'Lesson added successfully.'
  };
};

export const updateAdminTopicLesson = async ({ topicId, lessonId, title, description, mediaType, mediaUrl }) => {
  const safeTopicId = String(topicId || '').trim();
  const safeLessonId = String(lessonId || '').trim();
  if (!safeTopicId) {
    throw new ApiError('Invalid topic id.');
  }
  if (!safeLessonId) {
    throw new ApiError('Invalid lesson id.');
  }

  const response = await fetch(
    `/api/admin/topics/${encodeURIComponent(safeTopicId)}/lessons/${encodeURIComponent(safeLessonId)}`,
    {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders()
      },
      body: JSON.stringify({ title, description, mediaType, mediaUrl })
    }
  );

  if (!response.ok) {
    handleUnauthorizedResponse(response);
    const parsed = await parseErrorBody(response);
    throw new ApiError(parsed.message, parsed.fieldErrors);
  }

  const body = await response.json();
  return {
    ok: body?.ok === true,
    item: body?.item || null,
    message: body?.message || 'Lesson updated successfully.'
  };
};

export const deleteAdminTopicLesson = async ({ topicId, lessonId }) => {
  const safeTopicId = String(topicId || '').trim();
  const safeLessonId = String(lessonId || '').trim();
  if (!safeTopicId) {
    throw new ApiError('Invalid topic id.');
  }
  if (!safeLessonId) {
    throw new ApiError('Invalid lesson id.');
  }

  const response = await fetch(
    `/api/admin/topics/${encodeURIComponent(safeTopicId)}/lessons/${encodeURIComponent(safeLessonId)}`,
    {
      method: 'DELETE',
      headers: {
        ...getAuthHeaders()
      }
    }
  );

  if (!response.ok) {
    handleUnauthorizedResponse(response);
    const parsed = await parseErrorBody(response);
    throw new ApiError(parsed.message, parsed.fieldErrors);
  }

  const body = await response.json();
  return {
    ok: body?.ok === true,
    message: body?.message || 'Lesson deleted successfully.'
  };
};
