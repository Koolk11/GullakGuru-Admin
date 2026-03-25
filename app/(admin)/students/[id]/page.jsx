import { notFound } from 'next/navigation';
import StudentDetailPage from '../../../../src/features/students/StudentDetailPage';
import { studentsData } from '../../../../src/data';

export default async function StudentDetailRoutePage({ params }) {
  const resolvedParams = await params;
  const student = studentsData.find((item) => item.id === resolvedParams.id);

  if (!student) {
    notFound();
  }

  return <StudentDetailPage student={student} />;
}
