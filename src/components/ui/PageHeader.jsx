import { cn } from '../../utils/cn';
import Button from './Button';

function PageHeader({ title, subtitle, actionLabel, onAction, rightSlot, className }) {
  return (
    <div className={cn('mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between', className)}>
      <div>
        <h1 className="text-2xl font-bold text-ink-900">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-ink-500">{subtitle}</p>}
      </div>

      <div className="flex w-full items-center gap-2 sm:w-auto">
        {rightSlot}
        {actionLabel && (
          <Button onClick={onAction} className="w-full sm:w-auto">
            {actionLabel}
          </Button>
        )}
      </div>
    </div>
  );
}

export default PageHeader;
