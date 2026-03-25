import { cn } from '../../utils/cn';

function Select({ className, children, ...props }) {
  return (
    <select className={cn('field-base h-11 pr-10', className)} {...props}>
      {children}
    </select>
  );
}

export default Select;
