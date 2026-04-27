import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { useRouter, useSearchParams } from 'next/navigation';
import toast from 'react-hot-toast';
import { BrandIcon, Button, Card, Input, PageLoader } from '../../components/ui';
import { useAuthState } from './useAuthState';
import { loginSchema } from '../../schemas/authSchemas';
import { loginAdmin } from '../../services/authApi';

function LoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const { isAuthenticated, isReady, login } = useAuthState();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting, isValid }
  } = useForm({
    mode: 'onChange',
    resolver: yupResolver(loginSchema),
    defaultValues: {
      email: '',
      password: ''
    }
  });

  const router = useRouter();
  const searchParams = useSearchParams();
  const resetSuccess = searchParams.get('resetSuccess') === '1';
  const resetEmail = searchParams.get('email') || '';
  const logoutSuccess = searchParams.get('logout') === '1';
  const sessionExpired = searchParams.get('session') === 'expired';

  useEffect(() => {
    if (isReady && isAuthenticated) {
      router.replace('/');
    }
  }, [isAuthenticated, isReady, router]);

  useEffect(() => {
    if (!resetSuccess) return;
    toast.success(`Password reset successful for ${resetEmail || 'your account'}. Please sign in.`, {
      id: 'reset-password-success'
    });
  }, [resetEmail, resetSuccess]);

  useEffect(() => {
    if (!logoutSuccess) return;
    toast.success('You have been logged out successfully.', {
      id: 'logout-success'
    });
  }, [logoutSuccess]);

  useEffect(() => {
    if (!sessionExpired) return;
    toast.error('Session expired. Please login again.', {
      id: 'session-expired'
    });
  }, [sessionExpired]);

  if (!isReady || isAuthenticated) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-brand-100 via-surface-page to-surface-page p-4">
        <PageLoader label="Checking session" />
      </div>
    );
  }

  const onSubmit = async (values) => {
    try {
      const response = await loginAdmin({
        email: values.email.trim(),
        password: values.password
      });
      toast.success(response.message || 'You have signed in successfully.');
      login({
        accessToken: response.accessToken,
        user: response.user
      });
      router.push('/');
    } catch (error) {
      toast.error(error.message || 'Sign-in failed. Please try again.');
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-b from-brand-100 via-surface-page to-surface-page p-4">
      <Card className="w-full max-w-md p-7 sm:p-8">
        <div className="mb-6 text-center">
          <BrandIcon className="mx-auto mb-3 h-12 w-12" />
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-700">Gullak Guru Admin</p>
          <h1 className="mt-2 text-2xl font-bold text-ink-900">Welcome Back</h1>
          <p className="mt-1 text-sm text-ink-500">Sign in to manage students, topics, quizzes, and reports.</p>
        </div>

        <form className="space-y-4" onSubmit={handleSubmit(onSubmit)}>
          <div>
            <label htmlFor="email" className="mb-1 block text-sm font-medium text-ink-700">
              Email
            </label>
            <Input
              id="email"
              type="email"
              placeholder="admin@gullakguru.com"
              {...register('email')}
            />
            {errors.email && <p className="mt-1 text-xs font-medium text-red-600">{errors.email.message}</p>}
          </div>

          <div>
            <label htmlFor="password" className="mb-1 block text-sm font-medium text-ink-700">
              Password
            </label>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? 'text' : 'password'}
                placeholder="Enter your password"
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

          <div className="flex justify-end">
            <Link href="/forgot-password" className="text-sm font-semibold text-brand-700 hover:text-brand-800">
              Forgot Password?
            </Link>
          </div>

          <Button type="submit" size="lg" className="mt-2 w-full" disabled={isSubmitting || !isValid}>
            {isSubmitting ? (
              <span className="inline-flex items-center gap-2">
                <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" aria-hidden="true">
                  <circle className="opacity-30" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" fill="none" />
                  <path className="opacity-90" fill="currentColor" d="M12 2a10 10 0 0 1 10 10h-3a7 7 0 0 0-7-7V2z" />
                </svg>
                Signing In...
              </span>
            ) : (
              'Login'
            )}
          </Button>
        </form>
      </Card>
    </div>
  );
}

export default LoginPage;
