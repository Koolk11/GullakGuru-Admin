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

  return (
    <div className="min-h-screen md:grid md:grid-cols-[18rem_1fr]">
      <Sidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />

      <main className="min-w-0 p-4 sm:p-6">
        <TopHeader
          title={currentTitle}
          breadcrumb={breadcrumb}
          onMenuClick={() => setIsSidebarOpen(true)}
          onLogout={onLogout}
          onProfileClick={() => router.push('/settings')}
        />
        {children}
      </main>
    </div>
  );
}

export default AdminLayout;
