import { cn } from '../../utils/cn';

function Card({ title, subtitle, action, className, children }) {
  return (
    <section className={cn('panel-surface p-5 sm:p-6', className)}>
      {(title || subtitle || action) && (
        <header className="mb-4 flex items-start justify-between gap-4">
          <div>
            {title && <h3 className="text-base font-bold text-ink-900">{title}</h3>}
            {subtitle && <p className="mt-1 text-sm font-medium text-ink-500">{subtitle}</p>}
          </div>
          {action}
        </header>
      )}
      {children}
    </section>
  );
}

export default Card;
