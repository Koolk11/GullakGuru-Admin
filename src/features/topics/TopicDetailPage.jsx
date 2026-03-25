import Link from 'next/link';
import { Badge, Card, MediaPreview } from '../../components/ui';

function TopicDetailPage({ topic }) {
  return (
    <div className="space-y-5">
      <Card className="overflow-hidden border-none bg-gradient-to-r from-brand-700 via-brand-600 to-brand-500 text-white shadow-soft">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-100">Topic Detail</p>
            <h3 className="mt-1 text-2xl font-extrabold text-white">{topic.title}</h3>
            <p className="mt-2 max-w-3xl text-sm text-brand-100">{topic.description}</p>
          </div>
          <Link
            href="/topics"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/35 bg-white/15 text-white transition hover:bg-white/25"
            title="Back to topics"
            aria-label="Back to topics"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current" aria-hidden="true">
              <path d="M14.71 6.29a1 1 0 0 1 0 1.41L10.41 12l4.3 4.29a1 1 0 1 1-1.42 1.42l-5-5a1 1 0 0 1 0-1.42l5-5a1 1 0 0 1 1.42 0z" />
            </svg>
          </Link>
        </div>
      </Card>

      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <Card title="Primary Media" subtitle="Hero media selected for this topic">
          <MediaPreview type={topic.mediaType} url={topic.mediaUrl} alt={topic.title} className="h-72 w-full" />
        </Card>

        <Card title="Topic Metrics" subtitle="Quick metadata and content status">
          <div className="space-y-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Topic ID</p>
              <p className="mt-1 text-sm font-bold text-ink-900">{topic.id}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Media Type</p>
              <div className="mt-2">
                <Badge tone="brand" className="uppercase">
                  {topic.mediaType}
                </Badge>
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Videos Added</p>
              <p className="mt-1 text-sm font-bold text-ink-900">{topic.videosAdded}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Created On</p>
              <p className="mt-1 text-sm font-bold text-ink-900">{topic.createdAt}</p>
            </div>
          </div>
        </Card>
      </div>

      <Card title="All Media Assets" subtitle="Preview of all linked media items in this topic">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {topic.mediaItems.map((item) => (
            <div key={item.id} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{item.id}</p>
                <Badge tone="brand" className="uppercase">
                  {item.type}
                </Badge>
              </div>
              <MediaPreview type={item.type} url={item.url} alt={`${topic.title} ${item.id}`} className="h-40 w-full" />
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

export default TopicDetailPage;
