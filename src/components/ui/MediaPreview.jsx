const resolveRenderableImageUrl = (url) => {
  const safeUrl = String(url || '').trim();
  if (!safeUrl) return safeUrl;

  try {
    const parsed = new URL(safeUrl);
    const host = parsed.hostname.toLowerCase();
    if (host === 'unsplash.com' && parsed.pathname.startsWith('/photos/')) {
      const normalizedPath = parsed.pathname.replace(/\/+$/, '');
      return `${parsed.origin}${normalizedPath}/download?force=true&w=900`;
    }
  } catch (_error) {
    return safeUrl;
  }

  return safeUrl;
};

function MediaPreview({ type, url, alt = 'Media preview', className = 'h-20 w-28' }) {
  const imageUrl = resolveRenderableImageUrl(url);

  return (
    <div className={`overflow-hidden rounded-lg border border-slate-200 bg-surface-muted ${className}`}>
      {type === 'video' ? (
        <video src={url} className="h-full w-full object-cover" muted />
      ) : (
        <img src={imageUrl} alt={alt} className="h-full w-full object-cover" />
      )}
    </div>
  );
}

export default MediaPreview;
