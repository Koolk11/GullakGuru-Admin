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

export const fetchAdminTeamMembers = async () => {
  const response = await fetch('/api/admin/team-members', {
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

export const fetchAdminTeamPageDraft = async () => {
  const response = await fetch('/api/admin/team-page', {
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
    page: body?.page || null
  };
};

export const saveAdminTeamPageDraft = async ({ heroTitle, heroDescription }) => {
  const response = await fetch('/api/admin/team-page', {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders()
    },
    body: JSON.stringify({
      heroTitle,
      heroDescription
    })
  });

  if (!response.ok) {
    handleUnauthorizedResponse(response);
    const parsed = await parseErrorBody(response);
    throw new ApiError(parsed.message, parsed.fieldErrors);
  }

  const body = await response.json();
  return {
    ok: body?.ok === true,
    page: body?.page || null,
    message: body?.message || 'Team page draft saved.'
  };
};

export const publishAdminTeamPage = async () => {
  const response = await fetch('/api/admin/team-page/publish', {
    method: 'POST',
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
    publishedAt: body?.publishedAt || '',
    message: body?.message || 'Team page published successfully.'
  };
};

export const createAdminTeamMember = async ({ name, role, bio, order, imageFile }) => {
  const formData = new FormData();
  formData.append('name', String(name || ''));
  formData.append('role', String(role || ''));
  formData.append('bio', String(bio || ''));
  formData.append('order', String(order || ''));
  if (imageFile) formData.append('image', imageFile);

  const response = await fetch('/api/admin/team-members', {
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
    item: body?.item || null,
    message: body?.message || 'Team member added successfully.'
  };
};

export const updateAdminTeamMember = async ({ memberId, name, role, bio, order, imageFile }) => {
  const safeMemberId = String(memberId || '').trim();
  if (!safeMemberId) {
    throw new ApiError('Invalid team member id.');
  }

  const formData = new FormData();
  formData.append('name', String(name || ''));
  formData.append('role', String(role || ''));
  formData.append('bio', String(bio || ''));
  formData.append('order', String(order || ''));
  if (imageFile) formData.append('image', imageFile);

  const response = await fetch(`/api/admin/team-members/${encodeURIComponent(safeMemberId)}`, {
    method: 'PATCH',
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
    item: body?.item || null,
    message: body?.message || 'Team member updated successfully.'
  };
};

export const deleteAdminTeamMember = async ({ memberId }) => {
  const safeMemberId = String(memberId || '').trim();
  if (!safeMemberId) {
    throw new ApiError('Invalid team member id.');
  }

  const response = await fetch(`/api/admin/team-members/${encodeURIComponent(safeMemberId)}`, {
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
    message: body?.message || 'Team member deleted successfully.'
  };
};
