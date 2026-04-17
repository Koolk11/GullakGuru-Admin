import { cn } from '../../utils/cn';
import { BrandIcon } from '../ui';
import SidebarItem from '../ui/SidebarItem';

const navItems = [
  {
    label: 'Dashboard',
    to: '/',
    icon: (
      <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
        <path d="M3 3h8v8H3zm10 0h8v5h-8zM3 13h5v8H3zm7 3h11v5H10z" />
      </svg>
    )
  },
  {
    label: 'Students',
    to: '/students',
    icon: (
      <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
        <path d="M12 12a4 4 0 1 0-4-4 4 4 0 0 0 4 4zm-7 9a7 7 0 0 1 14 0zM19 9a3 3 0 1 0-2.12-.88A3 3 0 0 0 19 9zm-1.5 4.2A5.7 5.7 0 0 1 22 18.7V21h-3v-1.3a8.6 8.6 0 0 0-1.5-4.8z" />
      </svg>
    )
  },
  {
    label: 'Topics',
    to: '/topics',
    icon: (
      <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
        <path d="M4 3h16v2H4zm0 4h16v14H4zm3 3v2h10v-2zm0 4v2h7v-2z" />
      </svg>
    )
  },
  // Question Bank is intentionally hidden for now based on current product scope.
  // {
  //   label: 'Question Bank',
  //   to: '/question-bank',
  //   icon: (
  //     <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
  //       <path d="M5 3h14a2 2 0 0 1 2 2v14H3V5a2 2 0 0 1 2-2zm2 5v2h10V8zm0 4v2h7v-2z" />
  //     </svg>
  //   )
  // },
  {
    label: 'Quizzes',
    to: '/quizzes',
    icon: (
      <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
        <path d="M4 4h16v4H4zm0 6h16v10H4zm3 3v2h4v-2zm6 0v2h4v-2z" />
      </svg>
    )
  },
  {
    label: 'Blog Posts',
    to: '/blog-posts',
    icon: (
      <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
        <path d="M5 4h14a2 2 0 0 1 2 2v14H3V6a2 2 0 0 1 2-2zm2 4v2h10V8zm0 4v2h10v-2zm0 4v2h6v-2z" />
      </svg>
    )
  },
  {
    label: 'Team Page',
    to: '/team-page',
    icon: (
      <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
        <path d="M12 12a4 4 0 1 0-4-4 4 4 0 0 0 4 4zm-7 9a7 7 0 0 1 14 0zM19 10a3 3 0 1 0-2.12-.88A3 3 0 0 0 19 10z" />
      </svg>
    )
  },
  {
    label: 'Reports',
    to: '/reports',
    icon: (
      <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
        <path d="M5 3h14v18H5zm3 4v2h8V7zm0 4v2h8v-2zm0 4v2h5v-2z" />
      </svg>
    )
  },
  {
    label: 'Settings',
    to: '/settings',
    icon: (
      <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
        <path d="M19.14 12.94a7.43 7.43 0 0 0 .05-.94 7.43 7.43 0 0 0-.05-.94l2.03-1.58-1.92-3.32-2.39.96a7.05 7.05 0 0 0-1.63-.94l-.36-2.54h-3.84l-.36 2.54a7.05 7.05 0 0 0-1.63.94l-2.39-.96-1.92 3.32 2.03 1.58a7.43 7.43 0 0 0-.05.94 7.43 7.43 0 0 0 .05.94l-2.03 1.58 1.92 3.32 2.39-.96c.5.39 1.05.72 1.63.94l.36 2.54h3.84l.36-2.54c.58-.22 1.13-.55 1.63-.94l2.39.96 1.92-3.32zM12 15.2A3.2 3.2 0 1 1 15.2 12 3.2 3.2 0 0 1 12 15.2z" />
      </svg>
    )
  }
];

function Sidebar({ isOpen, onClose, onLogout }) {
  return (
    <>
      <div
        className={cn(
          'fixed inset-0 z-30 bg-slate-900/30 transition md:hidden',
          isOpen ? 'opacity-100' : 'pointer-events-none opacity-0'
        )}
        onClick={onClose}
      />

      <aside
        className={cn(
          'admin-thin-scroll fixed left-0 top-0 z-40 flex h-screen w-72 flex-col overflow-y-auto border-r border-slate-200 bg-gradient-to-b from-white via-surface-page to-brand-50/40 p-5 transition-transform md:sticky md:translate-x-0',
          isOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="mb-7 flex items-center gap-3 rounded-2xl bg-gradient-to-br from-brand-700 via-brand-600 to-brand-500 p-4 text-white shadow-soft ring-1 ring-brand-400/40">
          <BrandIcon className="h-11 w-11 shrink-0" />
          <div>
            <p className="text-sm font-semibold text-brand-100">Gullak Guru</p>
            <p className="mt-0.5 text-xl font-extrabold tracking-tight">Admin Panel</p>
          </div>
        </div>

        <div className="mb-3 px-1">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-slate-400">Main Navigation</p>
        </div>

        <nav className="space-y-1.5">
          {navItems.map((item) => (
            <SidebarItem
              key={item.to}
              to={item.to}
              label={item.label}
              icon={item.icon}
              onClick={onClose}
              end={item.to === '/'}
            />
          ))}
        </nav>

        <div className="mt-6 rounded-2xl border border-brand-200/70 bg-white/80 p-3 shadow-card">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-400">Workspace</p>
          <p className="mt-1 text-sm font-bold text-ink-900">Gullak Admin</p>
          <p className="mt-0.5 text-xs font-medium text-ink-500">Manage everything from one place</p>
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="mt-auto flex h-12 w-full items-center justify-center gap-2 rounded-2xl border border-brand-300 bg-gradient-to-r from-brand-600 via-brand-500 to-brand-600 px-4 font-extrabold text-white shadow-soft transition hover:-translate-y-0.5 hover:from-brand-700 hover:to-brand-600 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-brand-200"
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
            <path d="M10 3h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-7v-3h6V6h-6zm-1 4 1.4 1.4-2.6 2.6H15v2H7.8l2.6 2.6L9 17l-5-5z" />
          </svg>
          <span>Logout</span>
        </button>
      </aside>
    </>
  );
}

export default Sidebar;
