import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { useRouter, useSearchParams } from 'next/navigation';
import toast from 'react-hot-toast';
import { BrandIcon, Button, Card, Input, PageLoader } from '../../components/ui';
import { useAuthState } from './useAuthState';
import { verifyOtpSchema } from '../../schemas/authSchemas';
import { forgotPassword, verifyOtp } from '../../services/authApi';

function OtpVerificationPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const email = searchParams.get('email') || '';
  const { isAuthenticated, isReady } = useAuthState();

  const [isResending, setIsResending] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(30);
  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting, isValid }
  } = useForm({
    mode: 'onChange',
    resolver: yupResolver(verifyOtpSchema),
    defaultValues: {
      otp: ''
    }
  });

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
    return (
      <div className="min-h-screen bg-gradient-to-b from-brand-100 via-surface-page to-surface-page p-4">
        <PageLoader label="Checking verification flow" />
      </div>
    );
  }

  const onSubmit = async (values) => {
    try {
      const response = await verifyOtp({
        email,
        otp: values.otp
      });

      if (response.ok) {
        toast.success(response.message || 'OTP verified successfully.');
        router.push(`/reset-password?email=${encodeURIComponent(email)}&verified=1&otp=${encodeURIComponent(values.otp)}`);
        return;
      }

      toast.error(response.message || 'Unable to verify OTP. Please try again.');
    } catch (error) {
      toast.error(error.message || 'Unable to verify OTP. Please try again.');
    }
  };

  const handleResend = async () => {
    if (secondsLeft > 0 || isResending) return;

    try {
      setIsResending(true);
      const response = await forgotPassword({ email });

      if (response.ok) {
        toast.success(response.message || 'OTP sent successfully.');
        setSecondsLeft(30);
        setValue('otp', '', { shouldValidate: true });
        return;
      }

      toast.error(response.message || 'Unable to resend OTP. Please try again.');
    } catch (error) {
      toast.error(error.message || 'Unable to resend OTP. Please try again.');
    } finally {
      setIsResending(false);
    }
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

        <form className="space-y-4" onSubmit={handleSubmit(onSubmit)} noValidate>
          <div>
            <label htmlFor="otp" className="mb-1 block text-sm font-medium text-ink-700">
              OTP
            </label>
            <Input
              id="otp"
              inputMode="numeric"
              maxLength={6}
              placeholder="Enter 6-digit OTP"
              {...register('otp')}
              onChange={(event) => {
                const digits = event.target.value.replace(/\D/g, '').slice(0, 6);
                setValue('otp', digits, { shouldValidate: true, shouldDirty: true });
              }}
              className="text-center text-lg tracking-[0.3em]"
            />
            {errors.otp && <p className="mt-1 text-xs font-medium text-red-600">{errors.otp.message}</p>}
          </div>

          <div className="flex items-center justify-between text-sm">
            <span className="text-ink-500">
              {secondsLeft > 0 ? `Resend in ${secondsLeft}s` : 'Didn\'t receive OTP?'}
            </span>
            <button
              type="button"
              onClick={handleResend}
              disabled={secondsLeft > 0 || isResending}
              className="font-semibold text-brand-700 disabled:cursor-not-allowed disabled:text-slate-400"
            >
              {isResending ? 'Resending...' : 'Resend OTP'}
            </button>
          </div>

          <Button type="submit" size="lg" className="w-full" disabled={isSubmitting || !isValid}>
            {isSubmitting ? (
              <span className="inline-flex items-center gap-2">
                <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" aria-hidden="true">
                  <circle className="opacity-30" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" fill="none" />
                  <path className="opacity-90" fill="currentColor" d="M12 2a10 10 0 0 1 10 10h-3a7 7 0 0 0-7-7V2z" />
                </svg>
                Verifying...
              </span>
            ) : (
              'Verify OTP'
            )}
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
