import StudentDetailPage from '../../../../src/features/students/StudentDetailPage';

export default async function StudentDetailRoutePage({ params }) {
  const resolvedParams = await params;
  return <StudentDetailPage studentId={resolvedParams.id} />;
}
