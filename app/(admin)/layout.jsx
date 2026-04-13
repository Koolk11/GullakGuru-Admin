'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import AdminLayout from '../../src/layouts/AdminLayout';
import { useAuthState } from '../../src/features/auth/useAuthState';
import { logoutAdmin } from '../../src/services/authApi';
import { PageLoader } from '../../src/components/ui';

export default function ProtectedAdminLayout({ children }) {
  const router = useRouter();
  const { isAuthenticated, isReady, logout } = useAuthState();

  useEffect(() => {
    if (isReady && !isAuthenticated) {
      router.replace('/login');
    }
  }, [isAuthenticated, isReady, router]);

  if (!isReady || !isAuthenticated) {
    return <PageLoader label="Checking session" />;
  }

  const handleLogout = async () => {
    try {
      await logoutAdmin();
    } catch (_error) {
      // Clear local auth state even if API fails, to avoid locking user in UI.
    } finally {
      logout();
      router.replace('/login?logout=1');
    }
  };

  return <AdminLayout onLogout={handleLogout}>{children}</AdminLayout>;
}
