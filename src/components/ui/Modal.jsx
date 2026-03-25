import { cn } from '../../utils/cn';
import Button from './Button';

function Modal({ open, title, onClose, className, children }) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm">
      <div className={cn('w-full max-w-2xl rounded-2xl border border-slate-200 bg-white p-5 shadow-soft sm:p-6', className)}>
        <div className="mb-4 flex items-center justify-between gap-3">
          <h3 className="text-lg font-semibold text-ink-900">{title}</h3>
          <Button variant="ghost" size="sm" onClick={onClose}>
            Close
          </Button>
        </div>
        {children}
      </div>
    </div>
  );
}

export default Modal;
