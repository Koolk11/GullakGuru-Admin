'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '../../utils/cn';

function SidebarItem({ to, label, end = false, onClick }) {
  const pathname = usePathname();
  const isActive = end ? pathname === to : pathname === to || pathname.startsWith(`${to}/`);

  return (
    <Link
      href={to}
      onClick={onClick}
      className={cn(
        'block rounded-xl px-4 py-3 text-sm font-semibold transition',
        isActive
          ? 'bg-gradient-to-r from-brand-100 to-brand-50 text-brand-800 font-bold shadow-sm ring-1 ring-brand-200'
          : 'text-ink-600 hover:bg-surface-muted hover:text-ink-900'
      )}
    >
      {label}
    </Link>
  );
}

export default SidebarItem;
