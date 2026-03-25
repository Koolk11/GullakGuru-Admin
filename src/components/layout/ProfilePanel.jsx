'use client';

import { useMemo, useState } from 'react';
import { Button, Input } from '../ui';

const panelSections = [
  { key: 'profile', label: 'Profile' },
  { key: 'password', label: 'Change Password' }
];

function ProfilePanel() {
  const [activeSection, setActiveSection] = useState('profile');
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileName, setProfileName] = useState('Admin User');
  const [profileImage, setProfileImage] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const panelTitle = useMemo(
    () => (activeSection === 'profile' ? 'Profile Details' : 'Change Password'),
    [activeSection]
  );

  const handleImageChange = (event) => {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setProfileImage(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <section className="panel-surface p-4 sm:p-5">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[14rem_1fr]">
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
         

          <nav className="mt-5 space-y-2">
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
            <div className="space-y-4">
              <div className="rounded-2xl border border-slate-200 p-4">
                <div className="flex items-center gap-3">
                  {profileImage ? (
                    <img
                      src={profileImage}
                      alt="Admin profile"
                      className="h-14 w-14 rounded-full border border-slate-200 object-cover"
                    />
                  ) : (
                    <div className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-100 text-lg font-bold text-brand-700">
                      AU
                    </div>
                  )}
                  <div>
                    <p className="text-base font-bold text-ink-900">{profileName}</p>
                    <p className="text-sm text-ink-500">admin@gullakguru.com</p>
                  </div>
                </div>
                {isEditingProfile ? (
                  <div className="mt-4">
                    <label className="inline-flex cursor-pointer items-center rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-ink-700 transition hover:bg-slate-100">
                      Upload Image
                      <input type="file" accept="image/*" className="hidden" onChange={handleImageChange} />
                    </label>
                  </div>
                ) : null}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-2">
                  <span className="text-sm font-semibold text-ink-700">Full Name</span>
                  <Input
                    value={profileName}
                    onChange={(event) => setProfileName(event.target.value)}
                    disabled={!isEditingProfile}
                    className={isEditingProfile ? '' : 'cursor-not-allowed opacity-70'}
                  />
                </label>
                <label className="space-y-2">
                  <span className="text-sm font-semibold text-ink-700">Email</span>
                  <Input defaultValue="admin@gullakguru.com" type="email" disabled className="cursor-not-allowed opacity-70" />
                </label>
              </div>

              {isEditingProfile ? (
                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={() => setIsEditingProfile(false)}>
                    Cancel
                  </Button>
                  <Button onClick={() => setIsEditingProfile(false)}>Save Profile</Button>
                </div>
              ) : null}
            </div>
          ) : (
            <div className="max-w-lg space-y-8 pt-6">
              <label className="block pb-1">
                <span className="mb-3 block text-sm font-semibold text-ink-700">Current Password</span>
                <div className="relative">
                  <Input
                    type={showCurrentPassword ? 'text' : 'password'}
                    placeholder="Enter current password"
                    className="h-11 pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPassword((prev) => !prev)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
                    aria-label={showCurrentPassword ? 'Hide current password' : 'Show current password'}
                  >
                    {showCurrentPassword ? (
                      <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
                        <path d="M12 5c5.12 0 8.57 2.65 10.3 6-1.73 3.35-5.18 6-10.3 6S3.43 14.35 1.7 11C3.43 7.65 6.88 5 12 5zm0 2C8.44 7 5.89 8.68 4.33 11 5.89 13.32 8.44 15 12 15s6.11-1.68 7.67-4C18.11 8.68 15.56 7 12 7zm0 2.5A1.5 1.5 0 1 1 10.5 11 1.5 1.5 0 0 1 12 9.5z" />
                      </svg>
                    ) : (
                      <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
                        <path d="M2.81 2.81 1.39 4.22l3.01 3.01A11.79 11.79 0 0 0 1.7 12c1.73 3.35 5.18 6 10.3 6 2 0 3.76-.41 5.28-1.1l3.5 3.5 1.41-1.41L2.81 2.81zM12 16c-3.56 0-6.11-1.68-7.67-4 .63-.95 1.44-1.8 2.41-2.47l1.67 1.67A4.97 4.97 0 0 0 12 17c.69 0 1.35-.14 1.95-.39l1.79 1.79c-1.08.39-2.3.6-3.74.6zm0-8a4 4 0 0 1 4 4c0 .35-.05.69-.13 1.01l-1.57-1.57A2.5 2.5 0 0 0 12.56 9.7L10.99 8.13c.32-.08.66-.13 1.01-.13zm9.3 4a11.63 11.63 0 0 1-2.78 3.58l-1.44-1.44a9.37 9.37 0 0 0 2.57-2.14c-1.56-2.32-4.11-4-7.66-4-.69 0-1.34.06-1.96.19L8.39 6.55c1.08-.35 2.3-.55 3.61-.55 5.12 0 8.57 2.65 10.3 6z" />
                      </svg>
                    )}
                  </button>
                </div>
              </label>
              <label className="block pb-1">
                <span className="mb-3 block text-sm font-semibold text-ink-700">New Password</span>
                <div className="relative">
                  <Input
                    type={showNewPassword ? 'text' : 'password'}
                    placeholder="Enter new password"
                    className="h-11 pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword((prev) => !prev)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
                    aria-label={showNewPassword ? 'Hide new password' : 'Show new password'}
                  >
                    {showNewPassword ? (
                      <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
                        <path d="M12 5c5.12 0 8.57 2.65 10.3 6-1.73 3.35-5.18 6-10.3 6S3.43 14.35 1.7 11C3.43 7.65 6.88 5 12 5zm0 2C8.44 7 5.89 8.68 4.33 11 5.89 13.32 8.44 15 12 15s6.11-1.68 7.67-4C18.11 8.68 15.56 7 12 7zm0 2.5A1.5 1.5 0 1 1 10.5 11 1.5 1.5 0 0 1 12 9.5z" />
                      </svg>
                    ) : (
                      <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
                        <path d="M2.81 2.81 1.39 4.22l3.01 3.01A11.79 11.79 0 0 0 1.7 12c1.73 3.35 5.18 6 10.3 6 2 0 3.76-.41 5.28-1.1l3.5 3.5 1.41-1.41L2.81 2.81zM12 16c-3.56 0-6.11-1.68-7.67-4 .63-.95 1.44-1.8 2.41-2.47l1.67 1.67A4.97 4.97 0 0 0 12 17c.69 0 1.35-.14 1.95-.39l1.79 1.79c-1.08.39-2.3.6-3.74.6zm0-8a4 4 0 0 1 4 4c0 .35-.05.69-.13 1.01l-1.57-1.57A2.5 2.5 0 0 0 12.56 9.7L10.99 8.13c.32-.08.66-.13 1.01-.13zm9.3 4a11.63 11.63 0 0 1-2.78 3.58l-1.44-1.44a9.37 9.37 0 0 0 2.57-2.14c-1.56-2.32-4.11-4-7.66-4-.69 0-1.34.06-1.96.19L8.39 6.55c1.08-.35 2.3-.55 3.61-.55 5.12 0 8.57 2.65 10.3 6z" />
                      </svg>
                    )}
                  </button>
                </div>
              </label>
              <label className="block pb-1">
                <span className="mb-3 block text-sm font-semibold text-ink-700">Confirm New Password</span>
                <div className="relative">
                  <Input
                    type={showConfirmPassword ? 'text' : 'password'}
                    placeholder="Confirm new password"
                    className="h-11 pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
                    aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                  >
                    {showConfirmPassword ? (
                      <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
                        <path d="M12 5c5.12 0 8.57 2.65 10.3 6-1.73 3.35-5.18 6-10.3 6S3.43 14.35 1.7 11C3.43 7.65 6.88 5 12 5zm0 2C8.44 7 5.89 8.68 4.33 11 5.89 13.32 8.44 15 12 15s6.11-1.68 7.67-4C18.11 8.68 15.56 7 12 7zm0 2.5A1.5 1.5 0 1 1 10.5 11 1.5 1.5 0 0 1 12 9.5z" />
                      </svg>
                    ) : (
                      <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
                        <path d="M2.81 2.81 1.39 4.22l3.01 3.01A11.79 11.79 0 0 0 1.7 12c1.73 3.35 5.18 6 10.3 6 2 0 3.76-.41 5.28-1.1l3.5 3.5 1.41-1.41L2.81 2.81zM12 16c-3.56 0-6.11-1.68-7.67-4 .63-.95 1.44-1.8 2.41-2.47l1.67 1.67A4.97 4.97 0 0 0 12 17c.69 0 1.35-.14 1.95-.39l1.79 1.79c-1.08.39-2.3.6-3.74.6zm0-8a4 4 0 0 1 4 4c0 .35-.05.69-.13 1.01l-1.57-1.57A2.5 2.5 0 0 0 12.56 9.7L10.99 8.13c.32-.08.66-.13 1.01-.13zm9.3 4a11.63 11.63 0 0 1-2.78 3.58l-1.44-1.44a9.37 9.37 0 0 0 2.57-2.14c-1.56-2.32-4.11-4-7.66-4-.69 0-1.34.06-1.96.19L8.39 6.55c1.08-.35 2.3-.55 3.61-.55 5.12 0 8.57 2.65 10.3 6z" />
                      </svg>
                    )}
                  </button>
                </div>
              </label>

              <div className="flex justify-end pt-2">
                <Button>Update Password</Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export default ProfilePanel;
