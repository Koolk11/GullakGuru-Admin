import Link from 'next/link';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { useRouter, useSearchParams } from 'next/navigation';
import toast from 'react-hot-toast';
import { BrandIcon, Button, Card, Input, PageLoader } from '../../components/ui';
import { useAuthState } from './useAuthState';
import { forgotSchema } from '../../schemas/authSchemas';
import { forgotPassword } from '../../services/authApi';

function ForgotPasswordPage() {
  const { isAuthenticated, isReady } = useAuthState();
  const router = useRouter();
  const searchParams = useSearchParams();
  const emailFromQuery = searchParams.get('email') || '';
  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting, isValid }
  } = useForm({
    mode: 'onChange',
    resolver: yupResolver(forgotSchema),
    defaultValues: {
      email: ''
    }
  });

  useEffect(() => {
    if (emailFromQuery) {
      setValue('email', emailFromQuery, {
        shouldValidate: true
      });
    }
  }, [emailFromQuery, setValue]);

  useEffect(() => {
    if (isReady && isAuthenticated) {
      router.replace('/');
    }
  }, [isAuthenticated, isReady, router]);

  if (!isReady || isAuthenticated) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-brand-100 via-surface-page to-surface-page p-4">
        <PageLoader label="Checking session" />
      </div>
    );
  }

  const onSubmit = async (values) => {
    const nextEmail = values.email.trim();
    try {
      const response = await forgotPassword({ email: nextEmail });
      if (response.ok) {
        toast.success(response.message || 'If your email is registered, an OTP was sent.');
        router.push(`/otp-verification?email=${encodeURIComponent(nextEmail)}`);
        return;
      }

      toast.error(response.message || 'Unable to send OTP. Please try again.');
    } catch (error) {
      toast.error(error.message || 'Unable to send OTP. Please try again.');
    }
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

        <form className="space-y-4" onSubmit={handleSubmit(onSubmit)} noValidate>
          <div>
            <label htmlFor="recovery-email" className="mb-1 block text-sm font-medium text-ink-700">
              Email
            </label>
            <Input
              id="recovery-email"
              type="email"
              placeholder="admin@gullakguru.com"
              {...register('email')}
            />
            {errors.email && <p className="mt-1 text-xs font-medium text-red-600">{errors.email.message}</p>}
          </div>

          <Button type="submit" size="lg" className="w-full" disabled={isSubmitting || !isValid}>
            {isSubmitting ? (
              <span className="inline-flex items-center gap-2">
                <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" aria-hidden="true">
                  <circle className="opacity-30" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" fill="none" />
                  <path className="opacity-90" fill="currentColor" d="M12 2a10 10 0 0 1 10 10h-3a7 7 0 0 0-7-7V2z" />
                </svg>
                Sending OTP...
              </span>
            ) : (
              'Send OTP'
            )}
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
