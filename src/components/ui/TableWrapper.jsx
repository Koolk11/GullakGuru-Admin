import { cn } from '../../utils/cn';

function TableWrapper({ className, children }) {
  return (
    <div className={cn('panel-surface overflow-hidden', className)}>
      <div className="overflow-x-auto">
        <table className="min-w-full text-left text-sm text-ink-700">{children}</table>
      </div>
    </div>
  );
}

function Head({ children, className }) {
  return (
    <thead className={cn('bg-surface-muted text-xs uppercase tracking-wide text-ink-500', className)}>
      {children}
    </thead>
  );
}

function Body({ children, className }) {
  return <tbody className={cn('divide-y divide-slate-100', className)}>{children}</tbody>;
}

function Row({ children, className }) {
  return <tr className={cn('hover:bg-brand-50/40 transition', className)}>{children}</tr>;
}

function Th({ children, className }) {
  return <th className={cn('whitespace-nowrap px-5 py-3 font-semibold', className)}>{children}</th>;
}

function Td({ children, className }) {
  return <td className={cn('px-5 py-4 align-top', className)}>{children}</td>;
}

TableWrapper.Head = Head;
TableWrapper.Body = Body;
TableWrapper.Row = Row;
TableWrapper.Th = Th;
TableWrapper.Td = Td;

export default TableWrapper;
