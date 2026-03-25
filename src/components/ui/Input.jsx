import { cn } from '../../utils/cn';

function Input({ className, ...props }) {
  return <input className={cn('field-base h-11', className)} {...props} />;
}

export default Input;
