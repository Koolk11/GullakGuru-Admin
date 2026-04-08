import TopicDetailPage from '../../../../src/features/topics/TopicDetailPage';

export default async function TopicDetailRoutePage({ params }) {
  const resolvedParams = await params;
  return <TopicDetailPage topicId={resolvedParams.id} />;
}
