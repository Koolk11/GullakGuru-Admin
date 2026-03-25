'use client';

import { usePathname } from 'next/navigation';
import { cn } from '../../utils/cn';
import Link from 'next/link';

function SidebarItem({ to, label, icon, disabled = false, end = false, onClick }) {
  const pathname = usePathname();
  const isActive = !disabled && (end ? pathname === to : pathname === to || pathname.startsWith(`${to}/`));

  const itemContent = (
    <span className="flex items-center gap-2.5">
      <span
        className={cn(
          'inline-flex h-7 w-7 items-center justify-center rounded-lg border text-[13px] transition',
          isActive
            ? 'border-brand-200 bg-brand-100 text-brand-700'
            : 'border-slate-200 bg-white text-slate-500 group-hover:border-brand-100 group-hover:text-brand-700'
        )}
      >
        {icon}
      </span>
      <span>{label}</span>
      {isActive ? <span className="ml-auto h-2 w-2 rounded-full bg-brand-500" /> : null}
    </span>
  );

  if (disabled) {
    return (
      <div
        className="group block cursor-not-allowed rounded-xl px-3.5 py-2.5 text-sm font-semibold text-slate-400 opacity-75"
        title="Disabled for demo"
        aria-disabled="true"
      >
        {itemContent}
      </div>
    );
  }

  return (
    <Link
      href={to}
      onClick={onClick}
      className={cn(
        'group block rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all duration-200',
        isActive
          ? 'bg-gradient-to-r from-brand-100 via-brand-50 to-white text-brand-800 font-bold shadow-sm ring-1 ring-brand-200'
          : 'text-ink-600 hover:bg-white/90 hover:text-ink-900'
      )}
    >
      {itemContent}
    </Link>
  );
}

export default SidebarItem;
