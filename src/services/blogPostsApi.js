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

export const fetchAdminBlogPosts = async ({ q = '', page = 1, pageSize = 12 } = {}) => {
  const params = new URLSearchParams();
  if (q) params.set('q', q);
  params.set('page', String(page));
  params.set('pageSize', String(pageSize));

  const response = await fetch(`/api/admin/blog-posts?${params.toString()}`, {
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
    stats: body?.stats || { total: 0, published: 0, drafts: 0 },
    pagination: body?.pagination || { page: 1, pageSize, totalItems: 0, totalPages: 1 }
  };
};

export const createAdminBlogPost = async ({ title, author, googleDocUrl, summary, tags, status }) => {
  const response = await fetch('/api/admin/blog-posts', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders()
    },
    body: JSON.stringify({ title, author, googleDocUrl, summary, tags, status })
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
    message: body?.message || 'Blog post created successfully.'
  };
};

export const updateAdminBlogPost = async ({ postId, title, author, googleDocUrl, summary, tags, status }) => {
  const safePostId = String(postId || '').trim();
  if (!safePostId) {
    throw new ApiError('Invalid blog post id.');
  }

  const response = await fetch(`/api/admin/blog-posts/${encodeURIComponent(safePostId)}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders()
    },
    body: JSON.stringify({ title, author, googleDocUrl, summary, tags, status })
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
    message: body?.message || 'Blog post updated successfully.'
  };
};

export const deleteAdminBlogPost = async ({ postId }) => {
  const safePostId = String(postId || '').trim();
  if (!safePostId) {
    throw new ApiError('Invalid blog post id.');
  }

  const response = await fetch(`/api/admin/blog-posts/${encodeURIComponent(safePostId)}`, {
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
    message: body?.message || 'Blog post deleted successfully.'
  };
};

export const setAdminBlogPostPublishStatus = async ({ postId, status }) => {
  const safePostId = String(postId || '').trim();
  if (!safePostId) {
    throw new ApiError('Invalid blog post id.');
  }

  const response = await fetch(`/api/admin/blog-posts/${encodeURIComponent(safePostId)}/publish`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders()
    },
    body: JSON.stringify({ status })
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
    message: body?.message || 'Blog post status updated successfully.'
  };
};

export const getAdminBlogPostDoc = async ({ postId }) => {
  const safePostId = String(postId || '').trim();
  if (!safePostId) {
    throw new ApiError('Invalid blog post id.');
  }

  const response = await fetch(`/api/admin/blog-posts/${encodeURIComponent(safePostId)}/open-doc`, {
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
    docUrl: body?.docUrl || '',
    message: body?.message || 'Document link loaded successfully.'
  };
};
