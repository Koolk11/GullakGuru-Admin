'use client';

import { Toaster } from 'react-hot-toast';

function ToastProvider() {
  return (
    <Toaster
      position="top-right"
      toastOptions={{
        duration: 3500,
        style: {
          border: '1px solid #d6e4db',
          padding: '12px 14px',
          color: '#1f2937',
          fontSize: '14px',
          fontWeight: 600
        }
      }}
    />
  );
}

export default ToastProvider;
