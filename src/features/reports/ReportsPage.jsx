import { useMemo, useState } from 'react';
import { Button, Card, EmptyState, PageHeader, Pagination, TableWrapper } from '../../components/ui';
import { reportsData } from '../../data';

const PAGE_SIZE = 6;

function ReportRow({ report }) {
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
      <TableWrapper.Td className="text-right">
        <a href={`mailto:${report.email}?subject=Re:%20${encodeURIComponent(report.subject)}`}>
          <Button variant="secondary" size="sm">
            Reply via Email
          </Button>
        </a>
      </TableWrapper.Td>
    </TableWrapper.Row>
  );
}

function ReportsPage() {
  const [currentPage, setCurrentPage] = useState(1);

  const paginatedReports = useMemo(() => {
    const startIndex = (currentPage - 1) * PAGE_SIZE;
    return reportsData.slice(startIndex, startIndex + PAGE_SIZE);
  }, [currentPage]);

  return (
    <div>
      <PageHeader
        title="Report Management"
        subtitle="Review contact-us queries and respond externally through email."
      />

      {!reportsData.length ? (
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
                  <TableWrapper.Th className="text-right">Action</TableWrapper.Th>
                </TableWrapper.Row>
              </TableWrapper.Head>
              <TableWrapper.Body>
                {paginatedReports.map((report) => (
                  <ReportRow key={report.id} report={report} />
                ))}
              </TableWrapper.Body>
            </TableWrapper>
          </Card>
          <Pagination
            totalItems={reportsData.length}
            pageSize={PAGE_SIZE}
            currentPage={currentPage}
            onPageChange={setCurrentPage}
          />
        </>
      )}
    </div>
  );
}

export default ReportsPage;
