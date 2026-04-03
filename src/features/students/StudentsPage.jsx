import { useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import toast from 'react-hot-toast';
import {
  Badge,
  Card,
  EmptyState,
  Input,
  Pagination,
  PageHeader,
  TableWrapper
} from '../../components/ui';
import { fetchAdminStudents, updateStudentLifecycle, updateStudentVerification } from '../../services/studentsApi';

const PAGE_SIZE = 10;

const VERIFICATION_OPTIONS = [
  { label: 'All', value: 'ALL' },
  { label: 'Pending', value: 'PENDING_REVIEW' },
  { label: 'Approved', value: 'APPROVED' },
  { label: 'Rejected', value: 'REJECTED' }
];

const formatDate = (isoDate) => {
  if (!isoDate) return '-';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '-';
  return date.toISOString().slice(0, 10);
};

const formatName = (student) => `${student.firstName || ''} ${student.lastName || ''}`.trim() || 'Student';

function VerificationBadge({ value }) {
  const normalized = String(value || '').toUpperCase();
  if (normalized === 'APPROVED') return <Badge tone="success">approved</Badge>;
  if (normalized === 'REJECTED') return <Badge tone="danger">rejected</Badge>;
  return <Badge tone="warning">pending</Badge>;
}

function LifecycleBadge({ value }) {
  const normalized = String(value || '').toUpperCase();
  if (normalized === 'REJECTED') {
    return <Badge tone="danger">rejected</Badge>;
  }
  return <Badge tone={normalized === 'SUSPENDED' ? 'danger' : 'success'}>{normalized === 'SUSPENDED' ? 'suspended' : 'active'}</Badge>;
}

function StudentsPage() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const queryFromUrl = searchParams.get('q') || '';
  const verificationFromUrl = (searchParams.get('verification') || 'ALL').toUpperCase();
  const pageFromUrl = Math.max(1, Number(searchParams.get('page') || '1') || 1);

  const [students, setStudents] = useState([]);
  const [searchValue, setSearchValue] = useState(queryFromUrl);
  const [verificationFilter, setVerificationFilter] = useState(verificationFromUrl);
  const [currentPage, setCurrentPage] = useState(pageFromUrl);
  const [pagination, setPagination] = useState({ page: 1, pageSize: PAGE_SIZE, totalItems: 0, totalPages: 1 });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [updatingStudentId, setUpdatingStudentId] = useState('');
  const [updatingLifecycleStudentId, setUpdatingLifecycleStudentId] = useState('');

  const syncUrl = (next) => {
    const params = new URLSearchParams(searchParams.toString());

    if (next.q) params.set('q', next.q);
    else params.delete('q');

    if (next.verification && next.verification !== 'ALL') params.set('verification', next.verification);
    else params.delete('verification');

    params.set('page', String(next.page || 1));
    router.replace(`${pathname}?${params.toString()}`);
  };

  useEffect(() => {
    setSearchValue(queryFromUrl);
    setVerificationFilter(verificationFromUrl);
    setCurrentPage(pageFromUrl);
  }, [queryFromUrl, verificationFromUrl, pageFromUrl]);

  useEffect(() => {
    let isCancelled = false;

    const loadStudents = async () => {
      setIsLoading(true);
      setError('');
      try {
        const result = await fetchAdminStudents({
          q: queryFromUrl,
          status: verificationFromUrl,
          page: pageFromUrl,
          pageSize: PAGE_SIZE
        });

        if (isCancelled) return;

        setStudents(result.items || []);
        setPagination(result.pagination || { page: 1, pageSize: PAGE_SIZE, totalItems: 0, totalPages: 1 });
      } catch (loadError) {
        if (isCancelled) return;
        setStudents([]);
        setError(loadError.message || 'Unable to load students.');
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    };

    loadStudents();
    return () => {
      isCancelled = true;
    };
  }, [pageFromUrl, queryFromUrl, verificationFromUrl]);

  useEffect(() => {
    const totalPages = pagination.totalPages || 1;
    if (currentPage > totalPages) {
      const nextPage = totalPages;
      setCurrentPage(nextPage);
      syncUrl({ q: searchValue.trim(), verification: verificationFilter, page: nextPage });
    }
  }, [currentPage, pagination.totalPages, searchValue, verificationFilter]);

  const hasStudents = students.length > 0;

  const handleSearchChange = (event) => {
    const nextValue = event.target.value;
    setSearchValue(nextValue);
    syncUrl({ q: nextValue.trim(), verification: verificationFilter, page: 1 });
  };

  const handleFilterChange = (event) => {
    const nextFilter = event.target.value;
    setVerificationFilter(nextFilter);
    syncUrl({ q: searchValue.trim(), verification: nextFilter, page: 1 });
  };

  const handlePageChange = (nextPage) => {
    if (nextPage < 1 || nextPage > (pagination.totalPages || 1)) return;
    setCurrentPage(nextPage);
    syncUrl({ q: searchValue.trim(), verification: verificationFilter, page: nextPage });
  };

  const handleVerificationUpdate = async (student, nextStatus) => {
    if (!student?.id || !nextStatus || nextStatus === student.accountStatus) return;

    try {
      setUpdatingStudentId(student.id);
      setError('');
      const result = await updateStudentVerification({
        studentId: student.id,
        status: nextStatus
      });

      if (!result.ok) return;

      setStudents((prev) =>
        prev.map((item) =>
          item.id === student.id
            ? {
                ...item,
                accountStatus: result.student?.accountStatus || nextStatus,
                reviewedAt: result.student?.reviewedAt || item.reviewedAt,
                reviewNote: result.student?.reviewNote || item.reviewNote
              }
            : item
        )
      );
      toast.success(result.message || `Student ${nextStatus.toLowerCase()} successfully.`);
    } catch (updateError) {
      setError(updateError.message || 'Unable to update verification status.');
      toast.error(updateError.message || 'Unable to update verification status.');
    } finally {
      setUpdatingStudentId('');
    }
  };

  const getLifecycleStatus = (student) => {
    if (String(student?.accountStatus || '').toUpperCase() === 'REJECTED') {
      return 'REJECTED';
    }
    return String(student?.lifecycleStatus || 'ACTIVE').toUpperCase();
  };

  const toggleLifecycleStatus = async (student) => {
    const current = getLifecycleStatus(student);
    const next = current === 'SUSPENDED' ? 'ACTIVE' : 'SUSPENDED';

    try {
      setUpdatingLifecycleStudentId(student.id);
      setError('');
      const result = await updateStudentLifecycle({
        studentId: student.id,
        status: next
      });

      if (!result.ok) return;

      setStudents((prev) =>
        prev.map((item) =>
          item.id === student.id
            ? {
                ...item,
                lifecycleStatus: result.student?.lifecycleStatus || next
              }
            : item
        )
      );
      toast.success(result.message || `Student ${next === 'ACTIVE' ? 're-activated' : 'suspended'} successfully.`);
    } catch (updateError) {
      setError(updateError.message || 'Unable to update student status.');
      toast.error(updateError.message || 'Unable to update student status.');
    } finally {
      setUpdatingLifecycleStudentId('');
    }
  };

  const activeFiltersText = useMemo(() => {
    if (verificationFilter === 'ALL') return `${pagination.totalItems || 0} students shown`;
    const label = VERIFICATION_OPTIONS.find((item) => item.value === verificationFilter)?.label || 'Filtered';
    return `${pagination.totalItems || 0} ${label.toLowerCase()} students shown`;
  }, [pagination.totalItems, verificationFilter]);

  return (
    <div>
      <PageHeader
        title="Students Management"
        subtitle="Track student onboarding, verification status, and quickly find student records."
      />

      <Card className="mb-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-sm font-semibold text-ink-900">Student Directory</p>
            <p className="text-xs text-ink-500">{activeFiltersText}</p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="w-full sm:w-80">
              <Input
                placeholder="Search by name, email, or phone"
                value={searchValue}
                onChange={handleSearchChange}
              />
            </div>

            <select
              value={verificationFilter}
              onChange={handleFilterChange}
              className="h-11 min-w-44 rounded-xl border border-slate-300 bg-white px-3 text-sm font-medium text-ink-700 outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
            >
              {VERIFICATION_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </Card>

      {error ? (
        <Card className="mb-4 border-red-200 bg-red-50/70 p-3 text-sm font-medium text-red-700">{error}</Card>
      ) : null}

      {isLoading ? (
        <Card className="p-5 text-sm text-ink-600">Loading students...</Card>
      ) : !hasStudents ? (
        <EmptyState
          title="No students found"
          description="Try changing search text or verification filter to find matching students."
        />
      ) : (
        <>
          <TableWrapper>
            <TableWrapper.Head>
              <TableWrapper.Row>
                <TableWrapper.Th>Student</TableWrapper.Th>
                <TableWrapper.Th>Grade</TableWrapper.Th>
                <TableWrapper.Th>City/State</TableWrapper.Th>
                <TableWrapper.Th>Joined</TableWrapper.Th>
                <TableWrapper.Th>Status</TableWrapper.Th>
                <TableWrapper.Th>Verification</TableWrapper.Th>
                <TableWrapper.Th className="text-right">Action</TableWrapper.Th>
              </TableWrapper.Row>
            </TableWrapper.Head>

            <TableWrapper.Body>
              {students.map((student) => (
                <TableWrapper.Row key={student.id}>
                  <TableWrapper.Td>
                    <div className="flex items-center gap-3">
                      <img
                        src={student.profileImageUrl || '/placeholder-avatar.png'}
                        alt={formatName(student)}
                        className="h-11 w-11 rounded-xl border border-slate-200 object-cover"
                      />
                      <div>
                        <p className="font-semibold text-ink-900">{formatName(student)}</p>
                        <p className="text-xs text-ink-500">{student.email}</p>
                      </div>
                    </div>
                  </TableWrapper.Td>

                  <TableWrapper.Td className="text-sm text-ink-700">{student.grade || '-'}</TableWrapper.Td>
                  <TableWrapper.Td className="text-sm text-ink-500">{`${student.city || '-'}, ${student.state || '-'}`}</TableWrapper.Td>
                  <TableWrapper.Td className="text-sm text-ink-500">{formatDate(student.joinedAt)}</TableWrapper.Td>
                  <TableWrapper.Td>
                    <LifecycleBadge value={getLifecycleStatus(student)} />
                  </TableWrapper.Td>

                  <TableWrapper.Td>
                    {student.accountStatus === 'PENDING_REVIEW' ? (
                      <select
                        value="PENDING_REVIEW"
                        onChange={(event) => handleVerificationUpdate(student, event.target.value)}
                        disabled={updatingStudentId === student.id}
                        className="h-8 min-w-28 rounded-lg border border-amber-200 bg-amber-50 px-2 text-xs font-semibold text-amber-700 outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100 disabled:opacity-60"
                      >
                        <option value="PENDING_REVIEW">Pending</option>
                        <option value="APPROVED">Approve</option>
                        <option value="REJECTED">Reject</option>
                      </select>
                    ) : (
                      <VerificationBadge value={student.accountStatus} />
                    )}
                  </TableWrapper.Td>

                  <TableWrapper.Td className="text-right">
                    <div className="inline-flex items-center gap-2">
                      <Link
                        href={`/students/${student.id}`}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-100 hover:text-ink-900"
                        title="View student details"
                        aria-label={`View details for ${formatName(student)}`}
                      >
                        <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
                          <path d="M12 5c5.12 0 8.57 2.65 10.3 6-1.73 3.35-5.18 6-10.3 6S3.43 14.35 1.7 11C3.43 7.65 6.88 5 12 5zm0 2C8.44 7 5.89 8.68 4.33 11 5.89 13.32 8.44 15 12 15s6.11-1.68 7.67-4C18.11 8.68 15.56 7 12 7zm0 2.5A1.5 1.5 0 1 1 10.5 11 1.5 1.5 0 0 1 12 9.5z" />
                        </svg>
                      </Link>

                      <button
                        type="button"
                        onClick={() => toggleLifecycleStatus(student)}
                        disabled={updatingLifecycleStudentId === student.id || getLifecycleStatus(student) === 'REJECTED'}
                        className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border transition ${
                          getLifecycleStatus(student) === 'ACTIVE'
                            ? 'border-red-200 bg-red-50 text-red-600 hover:bg-red-100'
                            : 'border-emerald-200 bg-emerald-50 text-emerald-600 hover:bg-emerald-100'
                        } disabled:opacity-60`}
                        title={
                          getLifecycleStatus(student) === 'REJECTED'
                            ? 'Rejected student cannot be activated or suspended'
                            : getLifecycleStatus(student) === 'ACTIVE'
                              ? 'Suspend student'
                              : 'Activate student'
                        }
                        aria-label={
                          getLifecycleStatus(student) === 'REJECTED'
                            ? `Lifecycle actions disabled for ${formatName(student)}`
                            : getLifecycleStatus(student) === 'ACTIVE'
                              ? `Suspend ${formatName(student)}`
                              : `Activate ${formatName(student)}`
                        }
                      >
                        {getLifecycleStatus(student) === 'ACTIVE' ? (
                          <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
                            <path d="M8 6h3v12H8zM13 6h3v12h-3z" />
                          </svg>
                        ) : (
                          <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
                            <path d="M8 6v12l10-6z" />
                          </svg>
                        )}
                      </button>
                    </div>
                  </TableWrapper.Td>
                </TableWrapper.Row>
              ))}
            </TableWrapper.Body>
          </TableWrapper>

          <Pagination
            totalItems={pagination.totalItems || 0}
            pageSize={PAGE_SIZE}
            currentPage={currentPage}
            onPageChange={handlePageChange}
          />
        </>
      )}
    </div>
  );
}

export default StudentsPage;
