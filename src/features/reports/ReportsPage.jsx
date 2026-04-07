import { useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import toast from 'react-hot-toast';
import { Badge, Button, Card, EmptyState, Input, Modal, PageHeader, Pagination, Select, TableWrapper } from '../../components/ui';
import { fetchAdminReports, updateAdminReportStatus } from '../../services/reportsApi';

const PAGE_SIZE = 6;

function StatusBadge({ value }) {
  const normalized = String(value || 'PENDING').toUpperCase();
  if (normalized === 'RESPONDED') return <Badge tone="success">responded</Badge>;
  return <Badge tone="warning">pending</Badge>;
}

function ReportRow({ report, onReply, isUpdating }) {
  const mailtoHref = `mailto:${report.email}?subject=Re:%20${encodeURIComponent(report.subject)}`;

  return (
    <TableWrapper.Row>
      <TableWrapper.Td>
        <p className="font-semibold text-ink-900">{report.name}</p>
        <p className="text-xs text-ink-500">{report.email}</p>
      </TableWrapper.Td>
      <TableWrapper.Td>
        <p className="font-medium text-ink-900">{report.subject}</p>
      </TableWrapper.Td>
      <TableWrapper.Td className="max-w-md">
        <p className="line-clamp-3 text-sm text-ink-600">{report.message}</p>
      </TableWrapper.Td>
      <TableWrapper.Td className="text-sm text-ink-500">{report.date}</TableWrapper.Td>
      <TableWrapper.Td>
        <StatusBadge value={report.status} />
      </TableWrapper.Td>
      <TableWrapper.Td className="text-right">
        <Button variant="secondary" size="sm" onClick={() => onReply(report, mailtoHref)} disabled={isUpdating}>
          {isUpdating ? 'Updating...' : 'Reply via Email'}
        </Button>
      </TableWrapper.Td>
    </TableWrapper.Row>
  );
}

function ReportsPage() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const queryFromUrl = searchParams.get('q') || '';
  const pageFromUrl = Math.max(1, Number(searchParams.get('page') || '1') || 1);

  const [reports, setReports] = useState([]);
  const [searchValue, setSearchValue] = useState(queryFromUrl);
  const [currentPage, setCurrentPage] = useState(pageFromUrl);
  const [pagination, setPagination] = useState({ page: 1, pageSize: PAGE_SIZE, totalItems: 0, totalPages: 1 });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [updatingReportId, setUpdatingReportId] = useState('');
  const [selectedReport, setSelectedReport] = useState(null);
  const [selectedStatus, setSelectedStatus] = useState('RESPONDED');
  const [isStatusModalOpen, setIsStatusModalOpen] = useState(false);
  const [pendingReplyReport, setPendingReplyReport] = useState(null);
  const [replyWindowBlurred, setReplyWindowBlurred] = useState(false);

  const syncUrl = (next) => {
    const params = new URLSearchParams(searchParams.toString());
    if (next.q) params.set('q', next.q);
    else params.delete('q');
    params.set('page', String(next.page || 1));
    router.replace(`${pathname}?${params.toString()}`);
  };

  useEffect(() => {
    setSearchValue(queryFromUrl);
    setCurrentPage(pageFromUrl);
  }, [queryFromUrl, pageFromUrl]);

  useEffect(() => {
    let isCancelled = false;

    const loadReports = async () => {
      setIsLoading(true);
      setError('');
      try {
        const result = await fetchAdminReports({
          q: queryFromUrl,
          page: pageFromUrl,
          pageSize: PAGE_SIZE
        });
        if (isCancelled) return;

        setReports(result.items || []);
        setPagination(result.pagination || { page: 1, pageSize: PAGE_SIZE, totalItems: 0, totalPages: 1 });
      } catch (loadError) {
        if (isCancelled) return;
        setReports([]);
        setError(loadError.message || 'Unable to load reports.');
      } finally {
        if (!isCancelled) setIsLoading(false);
      }
    };

    loadReports();
    return () => {
      isCancelled = true;
    };
  }, [pageFromUrl, queryFromUrl]);

  useEffect(() => {
    if (!pendingReplyReport?.id) return undefined;

    const onBlur = () => {
      setReplyWindowBlurred(true);
    };

    const onFocus = () => {
      if (!replyWindowBlurred) return;
      setSelectedReport(pendingReplyReport);
      setSelectedStatus(String(pendingReplyReport.status || 'PENDING').toUpperCase() === 'RESPONDED' ? 'RESPONDED' : 'PENDING');
      setIsStatusModalOpen(true);
      setPendingReplyReport(null);
      setReplyWindowBlurred(false);
    };

    window.addEventListener('blur', onBlur);
    window.addEventListener('focus', onFocus);
    return () => {
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('focus', onFocus);
    };
  }, [pendingReplyReport, replyWindowBlurred]);

  const handleSearchChange = (event) => {
    const nextValue = event.target.value;
    setSearchValue(nextValue);
    syncUrl({ q: nextValue.trim(), page: 1 });
  };

  const handlePageChange = (nextPage) => {
    if (nextPage < 1 || nextPage > (pagination.totalPages || 1)) return;
    setCurrentPage(nextPage);
    syncUrl({ q: searchValue.trim(), page: nextPage });
  };

  const handleReply = (report, mailtoHref) => {
    if (!report?.id) return;
    setReplyWindowBlurred(false);
    setPendingReplyReport(report);
    window.location.href = mailtoHref;
  };

  const closeStatusModal = () => {
    if (updatingReportId) return;
    setIsStatusModalOpen(false);
    setSelectedReport(null);
  };

  const confirmStatusUpdate = async () => {
    if (!selectedReport?.id) return;

    const previousReports = reports;
    setUpdatingReportId(selectedReport.id);
    setReports((prev) =>
      prev.map((item) =>
        item.id === selectedReport.id
          ? {
              ...item,
              status: selectedStatus,
              respondedAt: selectedStatus === 'RESPONDED' ? new Date().toISOString() : null
            }
          : item
      )
    );

    try {
      setError('');
      const result = await updateAdminReportStatus({ reportId: selectedReport.id, status: selectedStatus });
      if (!result.ok) {
        throw new Error(result.message || 'Unable to update report status.');
      }
      toast.success(result.message || 'Report status updated.');
      setIsStatusModalOpen(false);
      setSelectedReport(null);
    } catch (updateError) {
      setReports(previousReports);
      const message = updateError.message || 'Unable to update report status.';
      setError(message);
      toast.error(message);
    } finally {
      setUpdatingReportId('');
    }
  };

  const hasReports = reports.length > 0;

  const activeFiltersText = useMemo(() => `${pagination.totalItems || 0} reports shown`, [pagination.totalItems]);

  return (
    <div>
      <PageHeader
        title="Report Management"
        subtitle="Review contact-us queries and respond externally through email."
      />

      <Card className="mb-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-sm font-semibold text-ink-900">Support Reports</p>
            <p className="text-xs text-ink-500">{activeFiltersText}</p>
          </div>
          <div className="w-full sm:w-80">
            <Input placeholder="Search by sender, email, subject, or message" value={searchValue} onChange={handleSearchChange} />
          </div>
        </div>
      </Card>

      {error ? (
        <Card className="mb-4 border-red-200 bg-red-50/70 p-3 text-sm font-medium text-red-700">{error}</Card>
      ) : null}

      {isLoading ? (
        <Card className="p-5 text-sm text-ink-600">Loading reports...</Card>
      ) : !hasReports ? (
        <EmptyState
          title="No support queries"
          description="Incoming contact queries will appear here once users submit them."
        />
      ) : (
        <>
          <Card className="p-0">
            <TableWrapper className="border-0 shadow-none">
              <TableWrapper.Head>
                <TableWrapper.Row>
                  <TableWrapper.Th>Sender</TableWrapper.Th>
                  <TableWrapper.Th>Subject</TableWrapper.Th>
                  <TableWrapper.Th>Message</TableWrapper.Th>
                  <TableWrapper.Th>Date</TableWrapper.Th>
                  <TableWrapper.Th>Status</TableWrapper.Th>
                  <TableWrapper.Th className="text-right">Action</TableWrapper.Th>
                </TableWrapper.Row>
              </TableWrapper.Head>
                <TableWrapper.Body>
                  {reports.map((report) => (
                    <ReportRow
                      key={report.id}
                      report={report}
                      onReply={handleReply}
                      isUpdating={updatingReportId === report.id}
                    />
                  ))}
                </TableWrapper.Body>
            </TableWrapper>
          </Card>
          <Pagination
            totalItems={pagination.totalItems}
            pageSize={PAGE_SIZE}
            currentPage={currentPage}
            onPageChange={handlePageChange}
          />
        </>
      )}

      <Modal open={isStatusModalOpen} title="Update Report Status" onClose={closeStatusModal} className="max-w-lg">
        <div className="space-y-4">
          <p className="text-sm text-ink-600">
            After replying via email, choose the status for this report.
          </p>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <p className="text-sm font-semibold text-ink-900">{selectedReport?.subject || '-'}</p>
            <p className="text-xs text-ink-500">{selectedReport?.email || '-'}</p>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-ink-700">Status</label>
            <Select value={selectedStatus} onChange={(event) => setSelectedStatus(event.target.value)}>
              <option value="PENDING">Pending</option>
              <option value="RESPONDED">Responded</option>
            </Select>
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={closeStatusModal} disabled={Boolean(updatingReportId)}>
              Cancel
            </Button>
            <Button type="button" onClick={confirmStatusUpdate} disabled={Boolean(updatingReportId)}>
              {updatingReportId ? 'Saving...' : 'Confirm'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export default ReportsPage;
