import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { BrandIcon, Button, Card, Input } from '../../components/ui';
import { useAuthState } from './useAuthState';

const initialForm = {
  password: '',
  confirmPassword: ''
};

function ResetPasswordPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isAuthenticated, isReady } = useAuthState();

  const email = searchParams.get('email') || '';
  const otpVerified = searchParams.get('verified') === '1';

  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isReady) return;

    if (isAuthenticated) {
      router.replace('/');
      return;
    }

    if (!email || !otpVerified) {
      router.replace('/forgot-password');
    }
  }, [email, isAuthenticated, isReady, otpVerified, router]);

  if (!isReady || isAuthenticated || !email || !otpVerified) {
    return null;
  }

  const validate = () => {
    const nextErrors = {};

    if (!form.password.trim()) {
      nextErrors.password = 'New password is required';
    } else if (form.password.length < 6) {
      nextErrors.password = 'Password must be at least 6 characters';
    }

    if (!form.confirmPassword.trim()) {
      nextErrors.confirmPassword = 'Please confirm password';
    } else if (form.confirmPassword !== form.password) {
      nextErrors.confirmPassword = 'Passwords do not match';
    }

    return nextErrors;
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const nextErrors = validate();

    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setIsSubmitting(true);

    setTimeout(() => {
      setIsSubmitting(false);
      router.replace(`/login?resetSuccess=1&email=${encodeURIComponent(email)}`);
    }, 550);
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

        <form className="space-y-4" onSubmit={handleSubmit} noValidate>
          <div>
            <label htmlFor="new-password" className="mb-1 block text-sm font-medium text-ink-700">
              New Password
            </label>
            <Input
              id="new-password"
              type="password"
              placeholder="Enter new password"
              value={form.password}
              onChange={(event) => setForm((prev) => ({ ...prev, password: event.target.value }))}
            />
            {errors.password && <p className="mt-1 text-xs font-medium text-red-600">{errors.password}</p>}
          </div>

          <div>
            <label htmlFor="confirm-password" className="mb-1 block text-sm font-medium text-ink-700">
              Confirm Password
            </label>
            <Input
              id="confirm-password"
              type="password"
              placeholder="Confirm new password"
              value={form.confirmPassword}
              onChange={(event) => setForm((prev) => ({ ...prev, confirmPassword: event.target.value }))}
            />
            {errors.confirmPassword && <p className="mt-1 text-xs font-medium text-red-600">{errors.confirmPassword}</p>}
          </div>

          <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? 'Updating Password...' : 'Reset Password'}
          </Button>
        </form>
      </Card>
    </div>
  );
}

export default ResetPasswordPage;
