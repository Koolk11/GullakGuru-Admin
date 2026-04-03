import { useEffect, useMemo, useState } from 'react';
import { Button } from '../ui';
import { fetchAdminProfile } from '../../services/authApi';

function TopHeader({ title, breadcrumb, onMenuClick, onLogout, onProfileClick }) {
  const [profile, setProfile] = useState({
    fullName: 'Admin User',
    email: 'admin@gullakguru.com',
    profileImageUrl: ''
  });

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const result = await fetchAdminProfile();
        if (result.ok && result.user) {
          setProfile({
            fullName: result.user.fullName || 'Admin User',
            email: result.user.email || 'admin@gullakguru.com',
            profileImageUrl: result.user.profileImageUrl || ''
          });
        }
      } catch (_error) {
        // Keep fallback values if profile fetch fails.
      }
    };

    const handleProfileUpdated = (event) => {
      const detail = event?.detail || {};
      setProfile((prev) => ({
        fullName: detail.fullName || prev.fullName,
        email: detail.email || prev.email,
        profileImageUrl:
          typeof detail.profileImageUrl === 'string' ? detail.profileImageUrl : prev.profileImageUrl
      }));
    };

    loadProfile();
    window.addEventListener('gg:profile-updated', handleProfileUpdated);
    return () => {
      window.removeEventListener('gg:profile-updated', handleProfileUpdated);
    };
  }, []);

  const initials = useMemo(
    () =>
      String(profile.fullName || 'AU')
        .split(' ')
        .map((part) => part[0] || '')
        .join('')
        .slice(0, 2)
        .toUpperCase() || 'AU',
    [profile.fullName]
  );

  return (
    <header className="sticky top-0 z-20 mb-6 rounded-2xl border border-slate-200 bg-white/95 px-4 py-3 shadow-soft backdrop-blur sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onMenuClick}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:-translate-y-0.5 hover:bg-slate-50 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-brand-200 md:hidden"
            aria-label="Open sidebar"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5 stroke-current" fill="none" aria-hidden="true">
              <path d="M4 7h16M4 12h16M4 17h16" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
          <div className="min-w-0">
            <p className="truncate text-xs font-medium uppercase tracking-wider text-slate-400">
              {breadcrumb || 'Admin Console'}
            </p>
            <h2 className="truncate text-lg font-semibold text-slate-900">{title}</h2>
          </div>
        </div>

       

        <div className="order-2 ml-auto flex items-center gap-2.5 md:order-3">
          <button
            type="button"
            onClick={onProfileClick}
            className="inline-flex h-12 items-center gap-3 rounded-2xl border border-slate-200 bg-gradient-to-r from-white via-brand-50/70 to-white px-3.5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-brand-200"
            aria-label="Open profile settings"
          >
            <div className="hidden min-w-[10.5rem] text-right sm:block">
              <p className="text-sm font-bold text-ink-900">{profile.fullName}</p>
              <p className="text-xs font-medium text-ink-500">{profile.email}</p>
            </div>
            <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand-200 to-brand-400 font-bold text-brand-900 ring-2 ring-white">
              {profile.profileImageUrl ? (
                <img src={profile.profileImageUrl} alt="Admin profile" className="h-10 w-10 rounded-full object-cover" />
              ) : (
                <span>{initials}</span>
              )}
              <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white bg-emerald-500" />
            </div>
          </button>
          <Button
            variant="outline"
            size="sm"
            onClick={onLogout}
            className="h-12 rounded-2xl border-brand-200 bg-gradient-to-r from-brand-50 to-brand-100/70 px-4 font-bold text-brand-800 shadow-sm hover:from-brand-100 hover:to-brand-100"
          >
            Logout
          </Button>
        </div>
      </div>
    </header>
  );
}

export default TopHeader;
