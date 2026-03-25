import Link from 'next/link';
import { Badge, Card, ProgressBar } from '../../components/ui';

function StudentDetailPage({ student }) {
  return (
    <div className="space-y-5">
      <Card className="overflow-hidden border-none bg-gradient-to-r from-brand-700 via-brand-600 to-brand-500 text-white shadow-soft">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <img
              src={student.profilePicture}
              alt={student.name}
              className="h-20 w-20 rounded-2xl border border-white/40 object-cover shadow-lg"
            />
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-brand-100">Student Profile</p>
              <h3 className="mt-1 text-2xl font-extrabold text-white">{student.name}</h3>
              <p className="mt-1 text-sm text-brand-100">{student.email}</p>
            </div>
          </div>
          <Link
            href="/students"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/35 bg-white/15 text-white transition hover:bg-white/25"
            title="Back to students"
            aria-label="Back to students"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current" aria-hidden="true">
              <path d="M14.71 6.29a1 1 0 0 1 0 1.41L10.41 12l4.3 4.29a1 1 0 1 1-1.42 1.42l-5-5a1 1 0 0 1 0-1.42l5-5a1 1 0 0 1 1.42 0z" />
            </svg>
          </Link>
        </div>
      </Card>

      <div className="grid gap-5 lg:grid-cols-[1.35fr_1fr]">
        <Card title="Learning Snapshot" subtitle="Latest engagement and completion metrics">
          <div className="space-y-5">
            <ProgressBar value={student.progress} />
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Status</p>
                <div className="mt-2">
                  <Badge tone={student.status === 'active' ? 'success' : 'danger'}>{student.status}</Badge>
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Student ID</p>
                <p className="mt-2 text-sm font-bold text-ink-900">{student.id}</p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Enrolled On</p>
                <p className="mt-2 text-sm font-bold text-ink-900">{student.enrolledAt}</p>
              </div>
            </div>
          </div>
        </Card>

        <Card title="Personal Details" subtitle="Core account details and identity info">
          <div className="space-y-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Full Name</p>
              <p className="mt-1 text-sm font-bold text-ink-900">{student.name}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Email Address</p>
              <p className="mt-1 text-sm font-bold text-ink-900">{student.email}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Lifecycle Stage</p>
              <p className="mt-1 text-sm font-bold text-ink-900">
                {student.status === 'active' ? 'Actively learning' : 'Temporarily suspended'}
              </p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}

export default StudentDetailPage;
