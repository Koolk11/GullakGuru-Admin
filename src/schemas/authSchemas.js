import * as yup from 'yup';

export const loginSchema = yup.object({
  email: yup
    .string()
    .transform((value) => (typeof value === 'string' ? value.trim() : value))
    .required('Email is required')
    .email('Enter valid email')
    .matches(
      /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
      'Enter a valid email'
    ),
  password: yup
    .string()
    .required('Password is required')
    .min(8, 'Password length should be at least 8 characters')
    .max(14, 'Password length should be at most 14 characters')
    .matches(
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#])/,
      'Password must contain at least one uppercase, one lowercase, one number, and one special character'
    )
});

export const forgotSchema = yup.object().shape({
  email: yup
    .string()
    .transform((value) => (typeof value === 'string' ? value.trim() : value))
    .required('Email is required')
    .email('Enter valid email')
    .matches(
      /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
      'Enter a valid email'
    )
});

export const verifyOtpSchema = yup.object().shape({
  otp: yup
    .string()
    .required('OTP is required')
    .matches(/^\d{6}$/, 'Please enter a valid 6-digit OTP')
});

export const resetpasswordSchema = yup.object().shape({
  password: yup
    .string()
    .required('New password is required')
    .min(8, 'Password length should be at least 8 characters')
    .max(14, 'Password length should be at most 14 characters')
    .matches(
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#])/,
      'Password must contain at least one uppercase, one lowercase, one number, and one special character'
    ),
  password_confirmation: yup
    .string()
    .required('Please enter confirm password')
    .test(
      'passwords-match',
      'Passwords do not match',
      function (value) {
        const { password } = this.parent;
        return !value || value === password;
      }
    )
});

export const profileSchema = yup.object().shape({
  fullName: yup
    .string()
    .transform((value) => (typeof value === 'string' ? value.trim() : value))
    .required('Full name is required')
    .min(2, 'Name should be at least 2 characters')
    .max(60, 'Name should be at most 60 characters'),
  email: yup
    .string()
    .transform((value) => (typeof value === 'string' ? value.trim() : value))
    .required('Email is required')
    .email('Enter valid email')
    .matches(
      /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
      'Enter a valid email'
    )
});

export const changePasswordSchema = yup.object().shape({
  currentPassword: yup
    .string()
    .required('Current password is required')
    .min(8, 'Password length should be at least 8 characters')
    .max(14, 'Password length should be at most 14 characters')
    .matches(
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#])/,
      'Password must contain at least one uppercase, one lowercase, one number, and one special character'
    ),
  password: yup
    .string()
    .required('New password is required')
    .min(8, 'Password length should be at least 8 characters')
    .max(14, 'Password length should be at most 14 characters')
    .matches(
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#])/,
      'Password must contain at least one uppercase, one lowercase, one number, and one special character'
    ),
  password_confirmation: yup
    .string()
    .required('Please enter confirm password')
    .test(
      'passwords-match',
      'Passwords do not match',
      function (value) {
        const { password } = this.parent;
        return !value || value === password;
      }
    )
});
