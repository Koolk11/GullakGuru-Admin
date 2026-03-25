import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Badge,
  Card,
  EmptyState,
  Input,
  Pagination,
  PageHeader,
  ProgressBar,
  TableWrapper
} from '../../components/ui';
import { studentsData } from '../../data';

const PAGE_SIZE = 6;

function StudentStatusBadge({ status }) {
  return <Badge tone={status === 'active' ? 'success' : 'danger'}>{status}</Badge>;
}

function StudentActions({ student, onToggle }) {
  return (
    <div className="inline-flex items-center gap-2">
      <Link
        href={`/students/${student.id}`}
        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-100 hover:text-ink-900"
        title="View student details"
        aria-label={`View details for ${student.name}`}
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
          <path d="M12 5c5.12 0 8.57 2.65 10.3 6-1.73 3.35-5.18 6-10.3 6S3.43 14.35 1.7 11C3.43 7.65 6.88 5 12 5zm0 2C8.44 7 5.89 8.68 4.33 11 5.89 13.32 8.44 15 12 15s6.11-1.68 7.67-4C18.11 8.68 15.56 7 12 7zm0 2.5A1.5 1.5 0 1 1 10.5 11 1.5 1.5 0 0 1 12 9.5z" />
        </svg>
      </Link>

      <button
        type="button"
        onClick={() => onToggle(student.id)}
        className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border transition ${
          student.status === 'active'
            ? 'border-red-200 bg-red-50 text-red-600 hover:bg-red-100'
            : 'border-emerald-200 bg-emerald-50 text-emerald-600 hover:bg-emerald-100'
        }`}
        title={student.status === 'active' ? 'Suspend student' : 'Unsuspend student'}
        aria-label={student.status === 'active' ? `Suspend ${student.name}` : `Unsuspend ${student.name}`}
      >
        {student.status === 'active' ? (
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
  );
}

function StudentsPage() {
  const [students, setStudents] = useState(studentsData);
  const [searchValue, setSearchValue] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const filteredStudents = useMemo(() => {
    const query = searchValue.trim().toLowerCase();

    if (!query) return students;

    return students.filter(
      (student) =>
        student.name.toLowerCase().includes(query) ||
        student.email.toLowerCase().includes(query) ||
        student.id.toLowerCase().includes(query)
    );
  }, [searchValue, students]);

  const totalPages = Math.max(1, Math.ceil(filteredStudents.length / PAGE_SIZE));

  useEffect(() => {
    setCurrentPage(1);
  }, [searchValue]);

  useEffect(() => {
    setCurrentPage((prev) => Math.min(prev, totalPages));
  }, [totalPages]);

  const paginatedStudents = useMemo(() => {
    const startIndex = (currentPage - 1) * PAGE_SIZE;
    return filteredStudents.slice(startIndex, startIndex + PAGE_SIZE);
  }, [currentPage, filteredStudents]);

  const toggleStatus = (id) => {
    setStudents((prev) =>
      prev.map((student) =>
        student.id === id
          ? {
              ...student,
              status: student.status === 'active' ? 'suspended' : 'active'
            }
          : student
      )
    );
  };

  return (
    <div>
      <PageHeader
        title="Students Management"
        subtitle="Track learning progress, monitor status, and quickly find student records."
      />

      <Card className="mb-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-ink-900">Student Directory</p>
            <p className="text-xs text-ink-500">{filteredStudents.length} students shown</p>
          </div>
          <Input
            placeholder="Search by name, email, or ID"
            value={searchValue}
            onChange={(event) => setSearchValue(event.target.value)}
            className="sm:w-80"
          />
        </div>
      </Card>

      {!filteredStudents.length ? (
        <EmptyState
          title="No students found"
          description="Try updating your search or add new students once backend integration is available."
        />
      ) : (
        <>
          <TableWrapper>
            <TableWrapper.Head>
              <TableWrapper.Row>
                <TableWrapper.Th>Student</TableWrapper.Th>
                <TableWrapper.Th>Progress</TableWrapper.Th>
                <TableWrapper.Th>Status</TableWrapper.Th>
                <TableWrapper.Th>Joined</TableWrapper.Th>
                <TableWrapper.Th className="text-right">Action</TableWrapper.Th>
              </TableWrapper.Row>
            </TableWrapper.Head>

            <TableWrapper.Body>
              {paginatedStudents.map((student) => (
                <TableWrapper.Row key={student.id}>
                  <TableWrapper.Td>
                    <div className="flex items-center gap-3">
                      <img
                        src={student.profilePicture}
                        alt={student.name}
                        className="h-11 w-11 rounded-xl border border-slate-200 object-cover"
                      />
                      <div>
                        <p className="font-semibold text-ink-900">{student.name}</p>
                        <p className="text-xs text-ink-500">{student.email}</p>
                      </div>
                    </div>
                  </TableWrapper.Td>
                  <TableWrapper.Td className="min-w-52">
                    <ProgressBar value={student.progress} />
                  </TableWrapper.Td>
                  <TableWrapper.Td>
                    <StudentStatusBadge status={student.status} />
                  </TableWrapper.Td>
                  <TableWrapper.Td className="text-sm text-ink-500">{student.enrolledAt}</TableWrapper.Td>
                  <TableWrapper.Td className="text-right">
                    <StudentActions student={student} onToggle={toggleStatus} />
                  </TableWrapper.Td>
                </TableWrapper.Row>
              ))}
            </TableWrapper.Body>
          </TableWrapper>
          <Pagination
            totalItems={filteredStudents.length}
            pageSize={PAGE_SIZE}
            currentPage={currentPage}
            onPageChange={setCurrentPage}
          />
        </>
      )}
    </div>
  );
}

export default StudentsPage;
