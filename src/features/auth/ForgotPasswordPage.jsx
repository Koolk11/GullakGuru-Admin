import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { BrandIcon, Button, Card, Input } from '../../components/ui';
import { useAuthState } from './useAuthState';

function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { isAuthenticated, isReady } = useAuthState();
  const router = useRouter();
  const searchParams = useSearchParams();
  const emailFromQuery = searchParams.get('email') || '';

  useEffect(() => {
    if (emailFromQuery) {
      setEmail(emailFromQuery);
    }
  }, [emailFromQuery]);

  useEffect(() => {
    if (isReady && isAuthenticated) {
      router.replace('/');
    }
  }, [isAuthenticated, isReady, router]);

  if (!isReady || isAuthenticated) {
    return null;
  }

  const handleSubmit = (event) => {
    event.preventDefault();

    if (!email.trim()) {
      setError('Email is required');
      return;
    }

    setError('');
    setIsSubmitting(true);

    const nextEmail = email.trim();

    setTimeout(() => {
      setIsSubmitting(false);
      router.push(`/otp-verification?email=${encodeURIComponent(nextEmail)}`);
    }, 450);
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-b from-brand-100 via-surface-page to-surface-page p-4">
      <Card className="w-full max-w-md p-7 sm:p-8">
        <div className="mb-6 text-center">
          <BrandIcon className="mx-auto mb-3 h-12 w-12" />
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-700">Password Recovery</p>
          <h1 className="mt-2 text-2xl font-bold text-ink-900">Forgot Password?</h1>
          <p className="mt-1 text-sm text-ink-500">Enter your admin email to receive a verification OTP.</p>
        </div>

        <form className="space-y-4" onSubmit={handleSubmit} noValidate>
          <div>
            <label htmlFor="recovery-email" className="mb-1 block text-sm font-medium text-ink-700">
              Email
            </label>
            <Input
              id="recovery-email"
              type="email"
              placeholder="admin@gullakguru.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
            {error && <p className="mt-1 text-xs font-medium text-red-600">{error}</p>}
          </div>

          <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? 'Sending OTP...' : 'Send OTP'}
          </Button>
        </form>

        <p className="mt-5 text-center text-sm text-ink-500">
          Remembered your password?{' '}
          <Link href="/login" className="font-semibold text-brand-700 hover:text-brand-800">
            Back to Login
          </Link>
        </p>
      </Card>
    </div>
  );
}

export default ForgotPasswordPage;
