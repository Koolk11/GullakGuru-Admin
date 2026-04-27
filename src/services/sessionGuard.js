import {
  AUTH_ACTIVE_TAB_ID_KEY,
  AUTH_STATE_KEY,
  AUTH_TOKEN_KEY,
  AUTH_USER_KEY
} from '../features/auth/authStorage';

const clearStoredAuthState = () => {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(AUTH_STATE_KEY);
  localStorage.removeItem(AUTH_TOKEN_KEY);
  localStorage.removeItem(AUTH_USER_KEY);
  localStorage.removeItem(AUTH_ACTIVE_TAB_ID_KEY);
};

export const redirectToLoginOnUnauthorized = () => {
  if (typeof window === 'undefined') return;
  clearStoredAuthState();
  const currentPath = window.location.pathname || '';
  if (!currentPath.startsWith('/login')) {
    window.location.replace('/login?session=expired');
  }
};

export const handleUnauthorizedResponse = (response) => {
  if (Number(response?.status) === 401) {
    redirectToLoginOnUnauthorized();
  }
};
