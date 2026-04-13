function PageLoader({ label = 'Loading...' }) {
  return (
    <div className="flex min-h-[70vh] items-center justify-center" role="status" aria-label={label}>
      <div className="h-14 w-14 animate-spin rounded-full border-4 border-brand-100 border-t-brand-600" />
    </div>
  );
}

export default PageLoader;
