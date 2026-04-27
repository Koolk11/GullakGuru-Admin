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

export const fetchAdminReports = async ({ q = '', page = 1, pageSize = 10 } = {}) => {
  const params = new URLSearchParams();
  if (q) params.set('q', q);
  params.set('page', String(page));
  params.set('pageSize', String(pageSize));

  const response = await fetch(`/api/admin/reports?${params.toString()}`, {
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

export const updateAdminReportStatus = async ({ reportId, status }) => {
  const safeReportId = String(reportId || '').trim();
  const safeStatus = String(status || '').trim().toUpperCase();
  if (!safeReportId) {
    throw new Error('Invalid report id.');
  }
  if (!['PENDING', 'RESPONDED'].includes(safeStatus)) {
    throw new Error('Invalid status. Use PENDING or RESPONDED.');
  }

  const response = await fetch(`/api/admin/reports/${encodeURIComponent(safeReportId)}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders()
    },
    body: JSON.stringify({
      status: safeStatus
    })
  });

  if (!response.ok) {
    handleUnauthorizedResponse(response);
    throw new Error(await parseError(response));
  }

  const body = await response.json();
  return {
    ok: body?.ok === true,
    report: body?.report || null,
    message: body?.message || (safeStatus === 'RESPONDED' ? 'Report marked as responded.' : 'Report marked as pending.')
  };
};
