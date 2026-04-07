'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { Card, EmptyState } from '../../components/ui';
import { fetchAdminStudentDetail } from '../../services/studentsApi';

const formatDateTime = (isoDate) => {
  if (!isoDate) return '-';
  const value = new Date(isoDate);
  if (Number.isNaN(value.getTime())) return '-';
  return value.toLocaleString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });
};

function InfoCard({ label, value }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{label}</p>
      <p className="mt-2 text-sm font-semibold text-ink-900">{value || '-'}</p>
    </div>
  );
}

function StudentDetailPage({ studentId }) {
  const [student, setStudent] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let isCancelled = false;

    const load = async () => {
      setIsLoading(true);
      setError('');
      try {
        const result = await fetchAdminStudentDetail({ studentId });
        if (isCancelled) return;
        setStudent(result.student || null);
      } catch (loadError) {
        if (isCancelled) return;
        setStudent(null);
        setError(loadError.message || 'Unable to load student details.');
      } finally {
        if (!isCancelled) setIsLoading(false);
      }
    };

    load();
    return () => {
      isCancelled = true;
    };
  }, [studentId]);

  const fullName = useMemo(() => {
    const firstName = String(student?.firstName || '').trim();
    const lastName = String(student?.lastName || '').trim();
    return `${firstName} ${lastName}`.trim() || 'Student';
  }, [student]);

  if (isLoading) {
    return <Card className="p-5 text-sm text-ink-600">Loading student details...</Card>;
  }

  if (error) {
    return (
      <div className="space-y-4">
        <Card className="border-red-200 bg-red-50/70 p-4 text-sm font-medium text-red-700">{error}</Card>
        <Link
          href="/students"
          className="inline-flex h-10 items-center justify-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          Back to Students
        </Link>
      </div>
    );
  }

  if (!student) {
    return <EmptyState title="Student not found" description="This student record may have been removed or is unavailable." />;
  }

  return (
    <div className="space-y-5">
      <Card className="overflow-hidden border-none bg-gradient-to-r from-brand-700 via-brand-600 to-emerald-500 text-white shadow-soft">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-4">
            <img
              src={student.profileImageUrl || '/placeholder-avatar.png'}
              alt={fullName}
              className="h-20 w-20 rounded-2xl border border-white/40 object-cover shadow-lg"
            />
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-100">Student Profile</p>
              <h3 className="mt-1 text-2xl font-extrabold text-white">{fullName}</h3>
              <p className="mt-1 text-sm text-emerald-100">{student.email || '-'}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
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
        </div>
      </Card>

      <div className="grid gap-5 lg:grid-cols-[1.35fr_1fr]">
        <Card title="Personal Details" subtitle="Profile information submitted by the student">
          <div className="grid gap-3 sm:grid-cols-2">
            <InfoCard label="First Name" value={student.firstName} />
            <InfoCard label="Last Name" value={student.lastName} />
            <InfoCard label="Email" value={student.email} />
            <InfoCard label="Mobile" value={student.phone} />
            <InfoCard label="Grade" value={student.grade} />
            <InfoCard label="Gender" value={student.gender} />
            <InfoCard label="City" value={student.city} />
            <InfoCard label="State" value={student.state} />
            <div className="sm:col-span-2">
              <InfoCard label="Address" value={student.address} />
            </div>
          </div>
        </Card>

        <Card title="Account Timeline" subtitle="Lifecycle and review metadata">
          <div className="space-y-3">
            <InfoCard label="Student ID" value={student.id} />
            <InfoCard label="Joined" value={formatDateTime(student.joinedAt)} />
            <InfoCard label="Last Updated" value={formatDateTime(student.updatedAt)} />
            <InfoCard label="Reviewed At" value={formatDateTime(student.reviewedAt)} />
            <InfoCard label="Review Note" value={student.reviewNote || '-'} />
          </div>
        </Card>
      </div>
    </div>
  );
}

export default StudentDetailPage;
