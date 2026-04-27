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
      fieldErrors: body?.fieldErrors || {},
      csvErrors: Array.isArray(body?.csvErrors) ? body.csvErrors : []
    };
  } catch (_error) {
    return {
      message: 'Request failed. Please try again.',
      fieldErrors: {},
      csvErrors: []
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

export const fetchAdminQuizzes = async () => {
  const response = await fetch('/api/admin/quizzes', {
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

export const importAdminQuizzesCsv = async ({ file }) => {
  if (!file) {
    throw new ApiError('Please upload a CSV file.');
  }

  const formData = new FormData();
  formData.append('file', file);

  const response = await fetch('/api/admin/quizzes/import-csv', {
    method: 'POST',
    headers: {
      ...getAuthHeaders()
    },
    body: formData
  });

  if (!response.ok) {
    handleUnauthorizedResponse(response);
    const parsed = await parseErrorBody(response);
    const error = new ApiError(parsed.message, parsed.fieldErrors);
    error.csvErrors = parsed.csvErrors;
    throw error;
  }

  const body = await response.json();
  return {
    ok: body?.ok === true,
    message: body?.message || 'Quizzes imported successfully.',
    stats: body?.stats || { quizzesImported: 0, questionsImported: 0 }
  };
};

export const deleteAdminQuiz = async ({ quizId }) => {
  const safeQuizId = String(quizId || '').trim();
  if (!safeQuizId) {
    throw new ApiError('Invalid quiz id.');
  }

  const response = await fetch(`/api/admin/quizzes/${encodeURIComponent(safeQuizId)}`, {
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
    message: body?.message || 'Quiz deleted successfully.'
  };
};

export const downloadAdminQuizCsvTemplate = async () => {
  const response = await fetch('/api/admin/quizzes/template', {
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

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'quiz-upload-template.csv';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};
