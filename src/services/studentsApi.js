import { AUTH_TOKEN_KEY } from '../features/auth/authStorage';
import { handleUnauthorizedResponse } from './sessionGuard';

const parseError = async (response) => {
  try {
    const body = await response.json();
    return body?.error || body?.message || 'Request failed. Please try again.';
  } catch (_error) {
    return 'Request failed. Please try again.';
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

export const fetchAdminStudents = async ({ q = '', status = '', page = 1, pageSize = 10 } = {}) => {
  const params = new URLSearchParams();
  if (q) params.set('q', q);
  if (status && status !== 'ALL') params.set('status', status);
  params.set('page', String(page));
  params.set('pageSize', String(pageSize));

  const response = await fetch(`/api/admin/students?${params.toString()}`, {
    method: 'GET',
    headers: {
      ...getAuthHeaders()
    }
  });

  if (!response.ok) {
    handleUnauthorizedResponse(response);
    throw new Error(await parseError(response));
  }

  const body = await response.json();
  return {
    ok: body?.ok === true,
    items: Array.isArray(body?.items) ? body.items : [],
    pagination: body?.pagination || { page, pageSize, totalItems: 0, totalPages: 1 }
  };
};

export const updateStudentVerification = async ({ studentId, status, reviewNote = '' }) => {
  const response = await fetch(`/api/admin/students/${studentId}/approval`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders()
    },
    body: JSON.stringify({
      status,
      reviewNote
    })
  });

  if (!response.ok) {
    handleUnauthorizedResponse(response);
    throw new Error(await parseError(response));
  }

  const body = await response.json();
  return {
    ok: body?.ok === true,
    message: body?.message || 'Student verification updated.',
    student: body?.student || null
  };
};

export const updateStudentLifecycle = async ({ studentId, status }) => {
  const response = await fetch(`/api/admin/students/${studentId}/lifecycle`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders()
    },
    body: JSON.stringify({
      status
    })
  });

  if (!response.ok) {
    handleUnauthorizedResponse(response);
    throw new Error(await parseError(response));
  }

  const body = await response.json();
  return {
    ok: body?.ok === true,
    message: body?.message || 'Student status updated.',
    student: body?.student || null
  };
};

export const fetchAdminStudentDetail = async ({ studentId }) => {
  const safeStudentId = String(studentId || '').trim();
  if (!safeStudentId) {
    throw new Error('Invalid student id.');
  }

  const response = await fetch(`/api/admin/students/${encodeURIComponent(safeStudentId)}`, {
    method: 'GET',
    headers: {
      ...getAuthHeaders()
    }
  });

  if (!response.ok) {
    handleUnauthorizedResponse(response);
    throw new Error(await parseError(response));
  }

  const body = await response.json();
  return {
    ok: body?.ok === true,
    student: body?.student || null
  };
};
