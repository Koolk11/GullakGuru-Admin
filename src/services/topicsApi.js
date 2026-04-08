import { AUTH_TOKEN_KEY } from '../features/auth/authStorage';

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
    const parsed = await parseErrorBody(response);
    throw new ApiError(parsed.message, parsed.fieldErrors);
  }

  const body = await response.json();
  return {
    ok: body?.ok === true,
    topic: body?.topic || null
  };
};
