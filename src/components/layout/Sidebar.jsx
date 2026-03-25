import { cn } from '../../utils/cn';
import { BrandIcon } from '../ui';
import SidebarItem from '../ui/SidebarItem';

const navItems = [
  { label: 'Dashboard', to: '/' },
  { label: 'Students', to: '/students' },
  { label: 'Topics', to: '/topics' },
  { label: 'Question Bank', to: '/question-bank' },
  { label: 'Quizzes', to: '/quizzes' },
  { label: 'Reports', to: '/reports' },
  { label: 'Settings', to: '/settings' }
];

function Sidebar({ isOpen, onClose }) {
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
          'fixed left-0 top-0 z-40 h-screen w-72 border-r border-slate-200 bg-white p-5 transition-transform md:sticky md:translate-x-0',
          isOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="mb-8 flex items-center gap-3 rounded-2xl bg-brand-600 p-4 text-white">
          <BrandIcon className="h-11 w-11 shrink-0" />
          <div>
            <p className="text-sm font-medium text-brand-100">Gullak Guru</p>
            <p className="mt-0.5 text-xl font-bold">Admin Panel</p>
          </div>
        </div>

        <nav className="space-y-2">
          {navItems.map((item) => (
            <SidebarItem
              key={item.to}
              to={item.to}
              label={item.label}
              onClick={onClose}
              end={item.to === '/'}
            />
          ))}
        </nav>
      </aside>
    </>
  );
}

export default Sidebar;
