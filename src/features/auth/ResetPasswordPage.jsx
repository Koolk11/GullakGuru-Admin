import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { useRouter, useSearchParams } from 'next/navigation';
import toast from 'react-hot-toast';
import { BrandIcon, Button, Card, Input, PageLoader } from '../../components/ui';
import { useAuthState } from './useAuthState';
import { resetpasswordSchema } from '../../schemas/authSchemas';
import { resetPassword } from '../../services/authApi';

function ResetPasswordPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isAuthenticated, isReady } = useAuthState();

  const email = searchParams.get('email') || '';
  const otp = searchParams.get('otp') || '';
  const otpVerified = searchParams.get('verified') === '1';

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting, isValid }
  } = useForm({
    mode: 'onChange',
    resolver: yupResolver(resetpasswordSchema),
    defaultValues: {
      password: '',
      password_confirmation: ''
    }
  });

  useEffect(() => {
    if (!isReady) return;

    if (isAuthenticated) {
      router.replace('/');
      return;
    }

    if (!email || !otpVerified || !otp) {
      router.replace('/forgot-password');
    }
  }, [email, isAuthenticated, isReady, otp, otpVerified, router]);

  if (!isReady || isAuthenticated || !email || !otpVerified || !otp) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-brand-100 via-surface-page to-surface-page p-4">
        <PageLoader label="Checking reset password flow" />
      </div>
    );
  }

  const onSubmit = async (values) => {
    try {
      const response = await resetPassword({
        email,
        otp,
        newPassword: values.password
      });

      if (response.ok) {
        router.replace(`/login?resetSuccess=1&email=${encodeURIComponent(email)}`);
        return;
      }

      toast.error(response.message || 'Unable to reset password. Please try again.');
    } catch (error) {
      toast.error(error.message || 'Unable to reset password. Please try again.');
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-b from-brand-100 via-surface-page to-surface-page p-4">
      <Card className="w-full max-w-md p-7 sm:p-8">
        <div className="mb-6 text-center">
          <BrandIcon className="mx-auto mb-3 h-12 w-12" />
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-700">Reset Password</p>
          <h1 className="mt-2 text-2xl font-bold text-ink-900">Create New Password</h1>
          <p className="mt-1 text-sm text-ink-500">Set a strong password for {email}</p>
        </div>

        <form className="space-y-4" onSubmit={handleSubmit(onSubmit)} noValidate>
          <div>
            <label htmlFor="new-password" className="mb-1 block text-sm font-medium text-ink-700">
              New Password
            </label>
            <div className="relative">
              <Input
                id="new-password"
                type={showPassword ? 'text' : 'password'}
                placeholder="Enter new password"
                className="pr-11"
                {...register('password')}
              />
              <button
                type="button"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-700"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                title={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? (
                  <svg viewBox="0 0 24 24" className="h-5 w-5 fill-none stroke-current" strokeWidth="2" aria-hidden="true">
                    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                ) : (
                  <svg viewBox="0 0 24 24" className="h-5 w-5 fill-none stroke-current" strokeWidth="2" aria-hidden="true">
                    <path d="M3 3l18 18" />
                    <path d="M10.6 10.6A2 2 0 0 0 13.4 13.4" />
                    <path d="M9.9 5.1A10.9 10.9 0 0 1 12 5c6.5 0 10 7 10 7a14.7 14.7 0 0 1-4.2 4.7" />
                    <path d="M6.2 6.2A14.8 14.8 0 0 0 2 12s3.5 7 10 7a10.9 10.9 0 0 0 2.1-.1" />
                  </svg>
                )}
              </button>
            </div>
            {errors.password && <p className="mt-1 text-xs font-medium text-red-600">{errors.password.message}</p>}
          </div>

          <div>
            <label htmlFor="confirm-password" className="mb-1 block text-sm font-medium text-ink-700">
              Confirm Password
            </label>
            <div className="relative">
              <Input
                id="confirm-password"
                type={showConfirmPassword ? 'text' : 'password'}
                placeholder="Confirm new password"
                className="pr-11"
                {...register('password_confirmation')}
              />
              <button
                type="button"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-700"
                onClick={() => setShowConfirmPassword((prev) => !prev)}
                aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                title={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
              >
                {showConfirmPassword ? (
                  <svg viewBox="0 0 24 24" className="h-5 w-5 fill-none stroke-current" strokeWidth="2" aria-hidden="true">
                    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                ) : (
                  <svg viewBox="0 0 24 24" className="h-5 w-5 fill-none stroke-current" strokeWidth="2" aria-hidden="true">
                    <path d="M3 3l18 18" />
                    <path d="M10.6 10.6A2 2 0 0 0 13.4 13.4" />
                    <path d="M9.9 5.1A10.9 10.9 0 0 1 12 5c6.5 0 10 7 10 7a14.7 14.7 0 0 1-4.2 4.7" />
                    <path d="M6.2 6.2A14.8 14.8 0 0 0 2 12s3.5 7 10 7a10.9 10.9 0 0 0 2.1-.1" />
                  </svg>
                )}
              </button>
            </div>
            {errors.password_confirmation && (
              <p className="mt-1 text-xs font-medium text-red-600">{errors.password_confirmation.message}</p>
            )}
          </div>

          <Button type="submit" size="lg" className="w-full" disabled={isSubmitting || !isValid}>
            <span className="inline-flex w-[160px] items-center justify-center gap-2">
              {isSubmitting ? (
                <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" aria-hidden="true">
                  <circle className="opacity-30" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" fill="none" />
                  <path className="opacity-90" fill="currentColor" d="M12 2a10 10 0 0 1 10 10h-3a7 7 0 0 0-7-7V2z" />
                </svg>
              ) : null}
              <span>Reset Password</span>
            </span>
          </Button>
        </form>
      </Card>
    </div>
  );
}

export default ResetPasswordPage;
