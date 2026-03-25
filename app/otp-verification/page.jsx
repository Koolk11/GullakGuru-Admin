'use client';

import { Suspense } from 'react';
import OtpVerificationPage from '../../src/features/auth/OtpVerificationPage';

export default function OtpVerificationRoutePage() {
  return (
    <Suspense fallback={null}>
      <OtpVerificationPage />
    </Suspense>
  );
}
