function MediaPreview({ type, url, alt = 'Media preview', className = 'h-20 w-28' }) {
  return (
    <div className={`overflow-hidden rounded-lg border border-slate-200 bg-surface-muted ${className}`}>
      {type === 'video' ? (
        <video src={url} className="h-full w-full object-cover" muted />
      ) : (
        <img src={url} alt={alt} className="h-full w-full object-cover" />
      )}
    </div>
  );
}

export default MediaPreview;
