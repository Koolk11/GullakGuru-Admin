import { cn } from '../../utils/cn';

function Textarea({ className, rows = 4, ...props }) {
  return <textarea rows={rows} className={cn('field-base py-3', className)} {...props} />;
}

export default Textarea;
