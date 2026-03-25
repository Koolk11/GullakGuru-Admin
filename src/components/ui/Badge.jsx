import { cn } from '../../utils/cn';

const toneMap = {
  neutral: 'bg-slate-100 text-slate-700',
  success: 'bg-emerald-100 text-emerald-700',
  warning: 'bg-amber-100 text-amber-700',
  danger: 'bg-red-100 text-red-700',
  brand: 'bg-brand-100 text-brand-800'
};

function Badge({ tone = 'neutral', className, children }) {
  return (
    <span className={cn('inline-flex rounded-full px-3 py-1 text-xs font-semibold', toneMap[tone], className)}>
      {children}
    </span>
  );
}

export default Badge;
