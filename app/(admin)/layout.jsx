'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import AdminLayout from '../../src/layouts/AdminLayout';
import { useAuthState } from '../../src/features/auth/useAuthState';

export default function ProtectedAdminLayout({ children }) {
  const router = useRouter();
  const { isAuthenticated, isReady, logout } = useAuthState();

  useEffect(() => {
    if (isReady && !isAuthenticated) {
      router.replace('/login');
    }
  }, [isAuthenticated, isReady, router]);

  if (!isReady || !isAuthenticated) {
    return null;
  }

  const handleLogout = () => {
    logout();
    router.replace('/login');
  };

  return <AdminLayout onLogout={handleLogout}>{children}</AdminLayout>;
}
