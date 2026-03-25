import { notFound } from 'next/navigation';
import TopicDetailPage from '../../../../src/features/topics/TopicDetailPage';
import { topicsData } from '../../../../src/data';

export default async function TopicDetailRoutePage({ params }) {
  const resolvedParams = await params;
  const topic = topicsData.find((item) => item.id === resolvedParams.id);

  if (!topic) {
    notFound();
  }

  return <TopicDetailPage topic={topic} />;
}
