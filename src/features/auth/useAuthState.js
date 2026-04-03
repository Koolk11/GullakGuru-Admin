'use client';

import { useCallback, useEffect, useState } from 'react';
import { AUTH_STATE_KEY, AUTH_TOKEN_KEY, AUTH_USER_KEY } from './authStorage';

export function useAuthState() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [accessToken, setAccessToken] = useState('');
  const [user, setUser] = useState(null);

  useEffect(() => {
    const storedState = localStorage.getItem(AUTH_STATE_KEY) === 'true';
    const storedToken = localStorage.getItem(AUTH_TOKEN_KEY) || '';
    const storedUser = localStorage.getItem(AUTH_USER_KEY);

    setIsAuthenticated(storedState && Boolean(storedToken));
    setAccessToken(storedToken);
    setUser(storedUser ? JSON.parse(storedUser) : null);
    setIsReady(true);
  }, []);

  const login = useCallback((payload = {}) => {
    const token = String(payload.accessToken || '');
    const nextUser = payload.user || null;

    localStorage.setItem(AUTH_STATE_KEY, 'true');
    localStorage.setItem(AUTH_TOKEN_KEY, token);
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
