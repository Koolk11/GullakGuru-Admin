import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { BrandIcon, Button, Card, Input } from '../../components/ui';
import { useAuthState } from './useAuthState';

function OtpVerificationPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const email = searchParams.get('email') || '';
  const { isAuthenticated, isReady } = useAuthState();

  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(30);

  useEffect(() => {
    if (!secondsLeft) return undefined;

    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => clearInterval(timer);
  }, [secondsLeft]);

  useEffect(() => {
    if (!isReady) return;

    if (isAuthenticated) {
      router.replace('/');
      return;
    }

    if (!email) {
      router.replace('/forgot-password');
    }
  }, [email, isAuthenticated, isReady, router]);

  if (!isReady || isAuthenticated || !email) {
    return null;
  }

  const handleSubmit = (event) => {
    event.preventDefault();

    if (!otp.trim()) {
      setError('OTP is required');
      return;
    }

    if (!/^\d{6}$/.test(otp.trim())) {
      setError('Please enter a valid 6-digit OTP');
      return;
    }

    setError('');
    setIsSubmitting(true);

    setTimeout(() => {
      setIsSubmitting(false);
      router.push(`/reset-password?email=${encodeURIComponent(email)}&verified=1`);
    }, 500);
  };

  const handleResend = () => {
    setSecondsLeft(30);
    setError('');
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-b from-brand-100 via-surface-page to-surface-page p-4">
      <Card className="w-full max-w-md p-7 sm:p-8">
        <div className="mb-6 text-center">
          <BrandIcon className="mx-auto mb-3 h-12 w-12" />
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-700">OTP Verification</p>
          <h1 className="mt-2 text-2xl font-bold text-ink-900">Verify Code</h1>
          <p className="mt-1 text-sm text-ink-500">Enter the 6-digit OTP sent to {email}</p>
        </div>

        <form className="space-y-4" onSubmit={handleSubmit} noValidate>
          <div>
            <label htmlFor="otp" className="mb-1 block text-sm font-medium text-ink-700">
              OTP
            </label>
            <Input
              id="otp"
              inputMode="numeric"
              maxLength={6}
              placeholder="Enter 6-digit OTP"
              value={otp}
              onChange={(event) => setOtp(event.target.value.replace(/\D/g, ''))}
              className="text-center text-lg tracking-[0.3em]"
            />
            {error && <p className="mt-1 text-xs font-medium text-red-600">{error}</p>}
          </div>

          <div className="flex items-center justify-between text-sm">
            <span className="text-ink-500">
              {secondsLeft > 0 ? `Resend in ${secondsLeft}s` : 'Didn\'t receive OTP?'}
            </span>
            <button
              type="button"
              onClick={handleResend}
              disabled={secondsLeft > 0}
              className="font-semibold text-brand-700 disabled:cursor-not-allowed disabled:text-slate-400"
            >
              Resend OTP
            </button>
          </div>

          <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? 'Verifying...' : 'Verify OTP'}
          </Button>
        </form>

        <p className="mt-5 text-center text-sm text-ink-500">
          Wrong email?{' '}
          <Link
            href={`/forgot-password?email=${encodeURIComponent(email)}`}
            className="font-semibold text-brand-700 hover:text-brand-800"
          >
            Change Email
          </Link>
        </p>
      </Card>
    </div>
  );
}

export default OtpVerificationPage;
