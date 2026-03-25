'use client';

import { Suspense } from 'react';
import LoginPage from '../../src/features/auth/LoginPage';

export default function LoginRoutePage() {
  return (
    <Suspense fallback={null}>
      <LoginPage />
    </Suspense>
  );
}
