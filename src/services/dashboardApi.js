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

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const fetchDashboardWithRetry = async () => {
  const doFetch = () =>
    fetch('/api/admin/dashboard', {
      method: 'GET',
      headers: {
        ...getAuthHeaders()
      }
    });

  const firstResponse = await doFetch();
  if (firstResponse.ok || Number(firstResponse.status) < 500) {
    return firstResponse;
  }

  await wait(150);
  return doFetch();
};

const getStoredAccessToken = () => {
  if (typeof window === 'undefined') return '';
  return localStorage.getItem(AUTH_TOKEN_KEY) || '';
};

const getAuthHeaders = () => {
  const token = getStoredAccessToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
};

const emptyTrend = { labels: [], values: [] };

const normalizeTrend = (trend) => ({
  labels: Array.isArray(trend?.labels) ? trend.labels : [],
  values: Array.isArray(trend?.values) ? trend.values : []
});

export const fetchAdminDashboard = async () => {
  const response = await fetchDashboardWithRetry();

  if (!response.ok) {
    handleUnauthorizedResponse(response);
    throw new Error(await parseError(response));
  }

  const body = await response.json();

  return {
    ok: body?.ok === true,
    stats: {
      totalUsers: Number(body?.stats?.totalUsers || 0),
      totalTopics: Number(body?.stats?.totalTopics || 0),
      usersGrowthPercentThisMonth: Number(body?.stats?.usersGrowthPercentThisMonth || 0),
      topicsAddedThisWeek: Number(body?.stats?.topicsAddedThisWeek || 0)
    },
    trends: {
      users: {
        monthly: normalizeTrend(body?.trends?.users?.monthly || emptyTrend),
        yearly: normalizeTrend(body?.trends?.users?.yearly || emptyTrend)
      },
      topics: {
        monthly: normalizeTrend(body?.trends?.topics?.monthly || emptyTrend),
        yearly: normalizeTrend(body?.trends?.topics?.yearly || emptyTrend)
      }
    }
  };
};
