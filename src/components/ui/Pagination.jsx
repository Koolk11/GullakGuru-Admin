import { cn } from '../../utils/cn';

const getVisiblePages = (currentPage, totalPages) => {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  if (currentPage <= 4) {
    return [1, 2, 3, 4, 5, 'dots-right', totalPages];
  }

  if (currentPage >= totalPages - 3) {
    return [1, 'dots-left', totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
  }

  return [1, 'dots-left', currentPage - 1, currentPage, currentPage + 1, 'dots-right', totalPages];
};

function Pagination({ totalItems, pageSize = 6, currentPage, onPageChange, className }) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const startItem = totalItems === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(totalItems, currentPage * pageSize);
  const pageItems = getVisiblePages(currentPage, totalPages);

  if (totalPages <= 1) {
    return null;
  }

  return (
    <div className={cn('mt-4 flex flex-col gap-3 rounded-xl border border-slate-200 bg-white/70 p-3 sm:flex-row sm:items-center sm:justify-between', className)}>
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
        Showing {startItem}-{endItem} of {totalItems}
      </p>

      <div className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50/80 p-1">
        <button
          type="button"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage === 1}
          className="inline-flex h-8 items-center justify-center rounded-md px-2.5 text-xs font-bold text-slate-600 transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
        >
          Prev
        </button>

        {pageItems.map((item) =>
          typeof item === 'number' ? (
            <button
              key={item}
              type="button"
              onClick={() => onPageChange(item)}
              className={cn(
                'inline-flex h-8 min-w-8 items-center justify-center rounded-md px-2 text-xs font-bold transition',
                item === currentPage
                  ? 'bg-brand-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-white'
              )}
            >
              {item}
            </button>
          ) : (
            <span key={item} className="inline-flex h-8 min-w-8 items-center justify-center text-slate-400">
              ...
            </span>
          )
        )}

        <button
          type="button"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage === totalPages}
          className="inline-flex h-8 items-center justify-center rounded-md px-2.5 text-xs font-bold text-slate-600 transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
        >
          Next
        </button>
      </div>
    </div>
  );
}

export default Pagination;
