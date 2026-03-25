'use client';

import { Suspense } from 'react';
import ResetPasswordPage from '../../src/features/auth/ResetPasswordPage';

export default function ResetPasswordRoutePage() {
  return (
    <Suspense fallback={null}>
      <ResetPasswordPage />
    </Suspense>
  );
}
