'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  AUTH_ACTIVE_TAB_ID_KEY,
  AUTH_STATE_KEY,
  AUTH_TAB_ID_SESSION_KEY,
  AUTH_TOKEN_KEY,
  AUTH_USER_KEY
} from './authStorage';

const getTabId = () => {
  if (typeof window === 'undefined') return '';
  const existing = sessionStorage.getItem(AUTH_TAB_ID_SESSION_KEY);
  if (existing) return existing;

  const next =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `tab-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  sessionStorage.setItem(AUTH_TAB_ID_SESSION_KEY, next);
  return next;
};

const parseStoredUser = (raw) => {
  try {
    return raw ? JSON.parse(raw) : null;
  } catch (_error) {
    return null;
  }
};

export function useAuthState() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [accessToken, setAccessToken] = useState('');
  const [user, setUser] = useState(null);

  useEffect(() => {
    const tabId = getTabId();
    const storedState = localStorage.getItem(AUTH_STATE_KEY) === 'true';
    const storedToken = localStorage.getItem(AUTH_TOKEN_KEY) || '';
    const storedUser = parseStoredUser(localStorage.getItem(AUTH_USER_KEY));
    const activeTabId = localStorage.getItem(AUTH_ACTIVE_TAB_ID_KEY) || '';
    const shouldKeepAuthenticated =
      storedState && Boolean(storedToken) && (!activeTabId || activeTabId === tabId);

    setIsAuthenticated(shouldKeepAuthenticated);
    setAccessToken(storedToken);
    setUser(storedUser);
    setIsReady(true);

    const onStorage = (event) => {
      if (!event?.key) return;
      if (
        event.key !== AUTH_STATE_KEY &&
        event.key !== AUTH_TOKEN_KEY &&
        event.key !== AUTH_USER_KEY &&
        event.key !== AUTH_ACTIVE_TAB_ID_KEY
      ) {
        return;
      }

      const nextState = localStorage.getItem(AUTH_STATE_KEY) === 'true';
      const nextToken = localStorage.getItem(AUTH_TOKEN_KEY) || '';
      const nextUser = parseStoredUser(localStorage.getItem(AUTH_USER_KEY));
      const nextActiveTabId = localStorage.getItem(AUTH_ACTIVE_TAB_ID_KEY) || '';
      const nextAuthenticated =
        nextState && Boolean(nextToken) && (!nextActiveTabId || nextActiveTabId === tabId);

      setIsAuthenticated(nextAuthenticated);
      setAccessToken(nextToken);
      setUser(nextUser);
    };

    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const login = useCallback((payload = {}) => {
    const tabId = getTabId();
    const token = String(payload.accessToken || '');
    const nextUser = payload.user || null;

    localStorage.setItem(AUTH_STATE_KEY, 'true');
    localStorage.setItem(AUTH_TOKEN_KEY, token);
    localStorage.setItem(AUTH_ACTIVE_TAB_ID_KEY, tabId);
    if (nextUser) {
      localStorage.setItem(AUTH_USER_KEY, JSON.stringify(nextUser));
    } else {
      localStorage.removeItem(AUTH_USER_KEY);
    }
    setIsAuthenticated(true);
    setAccessToken(token);
    setUser(nextUser);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(AUTH_STATE_KEY);
    localStorage.removeItem(AUTH_TOKEN_KEY);
    localStorage.removeItem(AUTH_USER_KEY);
    localStorage.removeItem(AUTH_ACTIVE_TAB_ID_KEY);
    setIsAuthenticated(false);
    setAccessToken('');
    setUser(null);
  }, []);

  return {
    isAuthenticated,
    isReady,
    accessToken,
    user,
    login,
    logout
  };
}
