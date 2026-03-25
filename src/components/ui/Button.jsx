import { cn } from '../../utils/cn';

const variants = {
  primary: 'bg-brand-600 text-white shadow-sm hover:bg-brand-700 focus:ring-brand-200',
  secondary: 'bg-brand-100 text-brand-800 hover:bg-brand-200 focus:ring-brand-200',
  ghost: 'bg-transparent text-slate-700 hover:bg-slate-100 focus:ring-slate-200',
  outline: 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 focus:ring-brand-100',
  danger: 'bg-red-100 text-red-700 hover:bg-red-200 focus:ring-red-100'
};

const sizes = {
  sm: 'h-9 px-3 text-sm',
  md: 'h-10 px-4 text-sm',
  lg: 'h-11 px-5 text-base'
};

function Button({ className, children, variant = 'primary', size = 'md', type = 'button', ...props }) {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex items-center justify-center rounded-lg font-bold transition focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:opacity-60',
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export default Button;
