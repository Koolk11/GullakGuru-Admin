'use client';

import { useMemo, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import Sidebar from '../components/layout/Sidebar';
import TopHeader from '../components/layout/TopHeader';

const routeTitleMap = {
  '/': 'Dashboard',
  '/students': 'Students Management',
  '/topics': 'Topics Management',
  // '/question-bank': 'Question Bank Management',
  '/quizzes': 'Quizzes Management',
  '/blog-posts': 'Blog Posts',
  '/team-page': 'Team Page Management',
  '/reports': 'Reports Management',
  '/settings': 'Settings'
};

function AdminLayout({ onLogout, children }) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  const currentTitle = useMemo(() => {
    if (pathname.startsWith('/students/')) {
      return 'Student Details';
    }
    if (pathname.startsWith('/topics/')) {
      return 'Topic Details';
    }

    return routeTitleMap[pathname] || 'Admin Panel';
  }, [pathname]);
  const breadcrumb = useMemo(() => `Home / ${currentTitle}`, [currentTitle]);
  const isTeamPage = pathname === '/team-page';

  return (
    <div className="min-h-screen md:grid md:grid-cols-[18rem_1fr]">
      <Sidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} onLogout={onLogout} />

      <main className="min-w-0 p-4 sm:p-6">
        <div
          className={
            isTeamPage
              ? 'fixed left-0 right-0 top-0 z-40 bg-slate-50/92 px-4 pt-2 backdrop-blur-md sm:px-6 sm:pt-3 md:left-[18rem]'
              : ''
          }
        >
          <TopHeader
            title={currentTitle}
            breadcrumb={breadcrumb}
            onMenuClick={() => setIsSidebarOpen(true)}
            onProfileClick={() => router.push('/settings')}
          />
        </div>
        {isTeamPage ? <div className="h-30 sm:h-34" /> : null}
        {children}
      </main>
    </div>
  );
}

export default AdminLayout;
