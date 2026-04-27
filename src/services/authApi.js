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

const createApiError = (message, status) => {
  const error = new Error(message);
  error.status = Number(status) || 0;
  return error;
};

export const isUnauthorizedApiError = (error) => Number(error?.status) === 401;

const getStoredAccessToken = () => {
  if (typeof window === 'undefined') return '';
  return localStorage.getItem(AUTH_TOKEN_KEY) || '';
};

const getAuthHeaders = () => {
  const token = getStoredAccessToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
};

const postJson = async (url, payload) => {
  const hasPayload = typeof payload !== 'undefined';
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders()
    },
    ...(hasPayload ? { body: JSON.stringify(payload) } : {})
  });

  if (!response.ok) {
    handleUnauthorizedResponse(response);
    throw createApiError(await parseError(response), response.status);
  }

  return response.json();
};

export const loginAdmin = async (payload) => {
  const body = await postJson('/api/admin/auth/login', payload);
  return {
    ok: body?.ok === true,
    message: body?.message || 'Signed in successfully.',
    user: body?.user || null,
    accessToken: body?.accessToken || ''
  };
};

export const forgotPassword = async (payload) => {
  const body = await postJson('/api/admin/auth/forgot-password', payload);
  return {
    ok: body?.ok === true,
    message:
      body?.message ||
      (body?.ok === true
        ? 'If your email is registered, an OTP was sent.'
        : 'Unable to send OTP. Please try again.'),
    devOtp: body?.devOtp || ''
  };
};

export const verifyOtp = async (payload) => {
  const body = await postJson('/api/admin/auth/verify-otp', payload);
  return {
    ok: body?.ok === true,
    message: body?.message || 'OTP verified successfully.'
  };
};

export const resetPassword = async (payload) => {
  const body = await postJson('/api/admin/auth/reset-password', payload);
  return {
    ok: body?.ok === true,
    message: body?.message || 'Password reset successful.'
  };
};

export const logoutAdmin = async () => {
  const body = await postJson('/api/admin/auth/logout');
  return {
    ok: body?.ok === true,
    message: body?.message || 'Logged out successfully.'
  };
};

export const fetchAdminProfile = async () => {
  const response = await fetch('/api/admin/auth/profile', {
    method: 'GET',
    headers: {
      ...getAuthHeaders()
    }
  });

  if (!response.ok) {
    handleUnauthorizedResponse(response);
    throw createApiError(await parseError(response), response.status);
  }

  const body = await response.json();
  return {
    ok: body?.ok === true,
    user: body?.user || null,
    message: body?.message || 'Profile loaded successfully.'
  };
};

export const updateAdminProfile = async (payload) => {
  const response = await fetch('/api/admin/auth/profile', {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders()
    },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    handleUnauthorizedResponse(response);
    throw createApiError(await parseError(response), response.status);
  }

  const body = await response.json();
  return {
    ok: body?.ok === true,
    user: body?.user || null,
    message: body?.message || 'Profile updated successfully.'
  };
};

export const changeAdminPassword = async (payload) => {
  const body = await postJson('/api/admin/auth/change-password', payload);
  return {
    ok: body?.ok === true,
    message: body?.message || 'Password changed successfully.'
  };
};

export const uploadAdminProfileImage = async (file) => {
  const formData = new FormData();
  formData.append('image', file);

  const response = await fetch('/api/admin/auth/profile-image', {
    method: 'POST',
    headers: {
      ...getAuthHeaders()
    },
    body: formData
  });

  if (!response.ok) {
    handleUnauthorizedResponse(response);
    throw createApiError(await parseError(response), response.status);
  }

  const body = await response.json();
  return {
    ok: body?.ok === true,
    user: body?.user || null,
    imageUrl: body?.imageUrl || '',
    message: body?.message || 'Profile image updated successfully.'
  };
};
