'use client';

import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import toast from 'react-hot-toast';
import { Button, Input, PageLoader } from '../ui';
import { changePasswordSchema, profileSchema } from '../../schemas/authSchemas';
import {
  changeAdminPassword,
  fetchAdminProfile,
  updateAdminProfile,
  uploadAdminProfileImage
} from '../../services/authApi';

const panelSections = [
  { key: 'profile', label: 'Profile' },
  { key: 'password', label: 'Change Password' }
];

const closedEyeIcon = (
  <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
    <path d="M2.81 2.81 1.39 4.22l3.01 3.01A11.79 11.79 0 0 0 1.7 12c1.73 3.35 5.18 6 10.3 6 2 0 3.76-.41 5.28-1.1l3.5 3.5 1.41-1.41L2.81 2.81zM12 16c-3.56 0-6.11-1.68-7.67-4 .63-.95 1.44-1.8 2.41-2.47l1.67 1.67A4.97 4.97 0 0 0 12 17c.69 0 1.35-.14 1.95-.39l1.79 1.79c-1.08.39-2.3.6-3.74.6zm0-8a4 4 0 0 1 4 4c0 .35-.05.69-.13 1.01l-1.57-1.57A2.5 2.5 0 0 0 12.56 9.7L10.99 8.13c.32-.08.66-.13 1.01-.13zm9.3 4a11.63 11.63 0 0 1-2.78 3.58l-1.44-1.44a9.37 9.37 0 0 0 2.57-2.14c-1.56-2.32-4.11-4-7.66-4-.69 0-1.34.06-1.96.19L8.39 6.55c1.08-.35 2.3-.55 3.61-.55 5.12 0 8.57 2.65 10.3 6z" />
  </svg>
);

const openEyeIcon = (
  <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
    <path d="M12 5c5.12 0 8.57 2.65 10.3 6-1.73 3.35-5.18 6-10.3 6S3.43 14.35 1.7 11C3.43 7.65 6.88 5 12 5zm0 2C8.44 7 5.89 8.68 4.33 11 5.89 13.32 8.44 15 12 15s6.11-1.68 7.67-4C18.11 8.68 15.56 7 12 7zm0 2.5A1.5 1.5 0 1 1 10.5 11 1.5 1.5 0 0 1 12 9.5z" />
  </svg>
);

function ProfilePanel() {
  const [activeSection, setActiveSection] = useState('profile');
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [isLoadingProfile, setIsLoadingProfile] = useState(true);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [profileSnapshot, setProfileSnapshot] = useState({
    fullName: 'Admin User',
    email: '',
    profileImageUrl: ''
  });
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const profileForm = useForm({
    mode: 'onChange',
    resolver: yupResolver(profileSchema),
    defaultValues: {
      fullName: '',
      email: ''
    }
  });

  const passwordForm = useForm({
    mode: 'onChange',
    resolver: yupResolver(changePasswordSchema),
    defaultValues: {
      currentPassword: '',
      password: '',
      password_confirmation: ''
    }
  });

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const result = await fetchAdminProfile();
        if (result.ok && result.user) {
          const nextProfile = {
            fullName: result.user.fullName || 'Admin User',
            email: result.user.email || '',
            profileImageUrl: result.user.profileImageUrl || ''
          };
          setProfileSnapshot(nextProfile);
          profileForm.reset({
            fullName: nextProfile.fullName,
            email: nextProfile.email
          });
        }
      } catch (error) {
        toast.error(error.message || 'Unable to load profile. Please try again.', { id: 'profile-load-error' });
      } finally {
        setIsLoadingProfile(false);
      }
    };

    loadProfile();
  }, [profileForm]);

  const profileName = profileForm.watch('fullName') || 'Admin User';
  const profileEmail = profileForm.watch('email') || '';
  const profileImageUrl = profileSnapshot.profileImageUrl || '';

  const panelTitle = useMemo(
    () => (activeSection === 'profile' ? 'Profile Details' : 'Change Password'),
    [activeSection]
  );

  const handleCancelEdit = () => {
    profileForm.reset(profileSnapshot);
    setIsEditingProfile(false);
  };

  const emitProfileUpdated = (profileData) => {
    window.dispatchEvent(
      new CustomEvent('gg:profile-updated', {
        detail: {
          fullName: profileData.fullName || 'Admin User',
          email: profileData.email || '',
          profileImageUrl: profileData.profileImageUrl || ''
        }
      })
    );
  };

  const handleProfileImageUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      setIsUploadingImage(true);
        const result = await uploadAdminProfileImage(file);
        if (result.ok) {
          const nextImageUrl = result.user?.profileImageUrl || result.imageUrl || '';
          const nextProfile = {
            fullName: profileForm.getValues('fullName') || profileSnapshot.fullName,
            email: profileForm.getValues('email') || profileSnapshot.email,
            profileImageUrl: nextImageUrl
          };
          setProfileSnapshot((prev) => ({
            ...prev,
            profileImageUrl: nextImageUrl
          }));
          emitProfileUpdated(nextProfile);
          toast.success(result.message || 'Profile image updated successfully.');
        }
    } catch (error) {
      toast.error(error.message || 'Unable to upload image. Please try again.');
    } finally {
      setIsUploadingImage(false);
      event.target.value = '';
    }
  };

  const submitProfile = profileForm.handleSubmit(async (values) => {
    try {
      const result = await updateAdminProfile({
        fullName: values.fullName,
        email: values.email
      });

      if (result.ok && result.user) {
        const nextProfile = {
          fullName: result.user.fullName,
          email: result.user.email,
          profileImageUrl: result.user.profileImageUrl || profileSnapshot.profileImageUrl || ''
        };
        setProfileSnapshot(nextProfile);
        profileForm.reset(nextProfile);
        emitProfileUpdated(nextProfile);
        toast.success(result.message || 'Profile updated successfully.');
        setIsEditingProfile(false);
      }
    } catch (error) {
      toast.error(error.message || 'Unable to update profile. Please try again.');
    }
  });

  const submitPassword = passwordForm.handleSubmit(async (values) => {
    try {
      const result = await changeAdminPassword(values);
      if (result.ok) {
        toast.success(result.message || 'Password changed successfully.');
        passwordForm.reset({
          currentPassword: '',
          password: '',
          password_confirmation: ''
        });
        return;
      }
      toast.error(result.message || 'Unable to change password. Please try again.');
    } catch (error) {
      toast.error(error.message || 'Unable to change password. Please try again.');
    }
  });

  if (isLoadingProfile) {
    return <PageLoader label="Loading profile" />;
  }

  return (
    <section className="panel-surface p-4 sm:p-5">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[14rem_1fr]">
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <nav className="space-y-2">
            {panelSections.map((section) => (
              <button
                key={section.key}
                type="button"
                onClick={() => setActiveSection(section.key)}
                className={`w-full rounded-xl px-3 py-2 text-left text-sm font-semibold transition ${
                  activeSection === section.key
                    ? 'bg-brand-100 text-brand-800'
                    : 'text-slate-600 hover:bg-slate-200/70 hover:text-slate-800'
                }`}
              >
                {section.label}
              </button>
            ))}
          </nav>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
          <div className="mb-6 flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Account Settings</p>
              <h3 className="mt-1 text-xl font-bold text-ink-900">{panelTitle}</h3>
            </div>
            {activeSection === 'profile' ? (
              <button
                type="button"
                onClick={() => setIsEditingProfile((prev) => !prev)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition hover:bg-slate-100 hover:text-ink-900"
                aria-label={isEditingProfile ? 'Stop editing profile' : 'Edit profile'}
                title={isEditingProfile ? 'Stop editing profile' : 'Edit profile'}
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
                  <path d="M15.38 5.7 18.3 8.62 9.4 17.52 6.48 17.52 6.48 14.6zM19.01 4.99c.39.39.39 1.02 0 1.41l-1.12 1.12-2.92-2.92 1.12-1.12a1 1 0 0 1 1.41 0z" />
                </svg>
              </button>
            ) : null}
          </div>

          {activeSection === 'profile' ? (
            <form className="space-y-4" onSubmit={submitProfile} noValidate>
              <div className="rounded-2xl border border-slate-200 p-4">
                <div className="flex items-center gap-3">
                  {profileImageUrl ? (
                    <img
                      src={profileImageUrl}
                      alt="Admin profile"
                      className="h-14 w-14 rounded-full border border-slate-200 object-cover"
                    />
                  ) : (
                    <div className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-100 text-lg font-bold text-brand-700">
                      {String(profileName || 'AU')
                        .split(' ')
                        .map((part) => part[0] || '')
                        .join('')
                        .slice(0, 2)
                        .toUpperCase() || 'AU'}
                    </div>
                  )}
                  <div>
                    <p className="text-base font-bold text-ink-900">{profileName || 'Admin User'}</p>
                    <p className="text-sm text-ink-500">{profileEmail || 'admin@example.com'}</p>
                  </div>
                </div>
                {isEditingProfile ? (
                  <div className="mt-4">
                    <label className="inline-flex cursor-pointer items-center rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-ink-700 transition hover:bg-slate-100">
                      {isUploadingImage ? 'Uploading...' : 'Upload Image'}
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="hidden"
                        onChange={handleProfileImageUpload}
                        disabled={isUploadingImage || isLoadingProfile}
                      />
                    </label>
                  </div>
                ) : null}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-2">
                  <span className="text-sm font-semibold text-ink-700">Full Name</span>
                  <Input
                    {...profileForm.register('fullName')}
                    disabled={!isEditingProfile || isLoadingProfile}
                    className={!isEditingProfile ? 'cursor-not-allowed opacity-70' : ''}
                  />
                  {profileForm.formState.errors.fullName ? (
                    <p className="text-xs font-medium text-red-600">{profileForm.formState.errors.fullName.message}</p>
                  ) : null}
                </label>

                <label className="space-y-2">
                  <span className="text-sm font-semibold text-ink-700">Email</span>
                  <Input
                    type="email"
                    {...profileForm.register('email')}
                    disabled={!isEditingProfile || isLoadingProfile}
                    className={!isEditingProfile ? 'cursor-not-allowed opacity-70' : ''}
                  />
                  {profileForm.formState.errors.email ? (
                    <p className="text-xs font-medium text-red-600">{profileForm.formState.errors.email.message}</p>
                  ) : null}
                </label>
              </div>

              {isEditingProfile ? (
                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={handleCancelEdit} type="button">
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={profileForm.formState.isSubmitting || !profileForm.formState.isValid || isLoadingProfile}
                  >
                    <span className="inline-flex w-[150px] items-center justify-center gap-2">
                      {profileForm.formState.isSubmitting ? (
                        <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" aria-hidden="true">
                          <circle
                            className="opacity-30"
                            cx="12"
                            cy="12"
                            r="10"
                            stroke="currentColor"
                            strokeWidth="3"
                            fill="none"
                          />
                          <path className="opacity-90" fill="currentColor" d="M12 2a10 10 0 0 1 10 10h-3a7 7 0 0 0-7-7V2z" />
                        </svg>
                      ) : null}
                      <span>Save Profile</span>
                    </span>
                  </Button>
                </div>
              ) : null}
            </form>
          ) : (
            <form className="max-w-lg space-y-8 pt-6" onSubmit={submitPassword} noValidate>
              <label className="block pb-1">
                <span className="mb-3 block text-sm font-semibold text-ink-700">Current Password</span>
                <div className="relative">
                  <Input
                    type={showCurrentPassword ? 'text' : 'password'}
                    placeholder="Enter current password"
                    className="h-11 pr-10"
                    {...passwordForm.register('currentPassword')}
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPassword((prev) => !prev)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
                    aria-label={showCurrentPassword ? 'Hide current password' : 'Show current password'}
                  >
                    {showCurrentPassword ? openEyeIcon : closedEyeIcon}
                  </button>
                </div>
                {passwordForm.formState.errors.currentPassword ? (
                  <p className="mt-1 text-xs font-medium text-red-600">
                    {passwordForm.formState.errors.currentPassword.message}
                  </p>
                ) : null}
              </label>

              <label className="block pb-1">
                <span className="mb-3 block text-sm font-semibold text-ink-700">New Password</span>
                <div className="relative">
                  <Input
                    type={showNewPassword ? 'text' : 'password'}
                    placeholder="Enter new password"
                    className="h-11 pr-10"
                    {...passwordForm.register('password')}
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword((prev) => !prev)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
                    aria-label={showNewPassword ? 'Hide new password' : 'Show new password'}
                  >
                    {showNewPassword ? openEyeIcon : closedEyeIcon}
                  </button>
                </div>
                {passwordForm.formState.errors.password ? (
                  <p className="mt-1 text-xs font-medium text-red-600">{passwordForm.formState.errors.password.message}</p>
                ) : null}
              </label>

              <label className="block pb-1">
                <span className="mb-3 block text-sm font-semibold text-ink-700">Confirm New Password</span>
                <div className="relative">
                  <Input
                    type={showConfirmPassword ? 'text' : 'password'}
                    placeholder="Confirm new password"
                    className="h-11 pr-10"
                    {...passwordForm.register('password_confirmation')}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
                    aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                  >
                    {showConfirmPassword ? openEyeIcon : closedEyeIcon}
                  </button>
                </div>
                {passwordForm.formState.errors.password_confirmation ? (
                  <p className="mt-1 text-xs font-medium text-red-600">
                    {passwordForm.formState.errors.password_confirmation.message}
                  </p>
                ) : null}
              </label>

              <div className="flex justify-end pt-2">
                <Button
                  type="submit"
                  disabled={passwordForm.formState.isSubmitting || !passwordForm.formState.isValid || isLoadingProfile}
                >
                  <span className="inline-flex w-[190px] items-center justify-center gap-2">
                    {passwordForm.formState.isSubmitting ? (
                      <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" aria-hidden="true">
                        <circle
                          className="opacity-30"
                          cx="12"
                          cy="12"
                          r="10"
                          stroke="currentColor"
                          strokeWidth="3"
                          fill="none"
                        />
                        <path className="opacity-90" fill="currentColor" d="M12 2a10 10 0 0 1 10 10h-3a7 7 0 0 0-7-7V2z" />
                      </svg>
                    ) : null}
                    <span>Update Password</span>
                  </span>
                </Button>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}

export default ProfilePanel;
