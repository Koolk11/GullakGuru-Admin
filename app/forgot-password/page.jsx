'use client';

import { Suspense } from 'react';
import ForgotPasswordPage from '../../src/features/auth/ForgotPasswordPage';

export default function ForgotPasswordRoutePage() {
  return (
    <Suspense fallback={null}>
      <ForgotPasswordPage />
    </Suspense>
  );
}
