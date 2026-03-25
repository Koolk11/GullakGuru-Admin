import { useRouter } from 'next/navigation';
import { Badge, Button, Card, PageHeader, StatCard } from '../../components/ui';
import { dashboardStats, recentActivities, weeklySummary } from '../../data';

function DashboardPage() {
  const router = useRouter();

  return (
    <div>
      <PageHeader
        title="Dashboard"
        subtitle="Quick overview of your educational platform operations."
      />

      <section className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Registered Users"
          value={dashboardStats.totalUsers.toLocaleString()}
          hint="+12.4% this month"
          tone="success"
        />
        <StatCard
          title="Topics Added"
          value={dashboardStats.totalTopics}
          hint="+8 this week"
          tone="brand"
        />
        <StatCard
          title="Active Quizzes"
          value={dashboardStats.activeQuizzes}
          hint="3 published today"
          tone="warning"
        />
        <StatCard
          title="Open Reports"
          value={dashboardStats.openReports}
          hint="5 need response"
          tone="danger"
        />
      </section>

      <section className="mb-6 grid gap-6 xl:grid-cols-[1.45fr_1fr]">
        <Card title="Recent Activity" subtitle="Latest updates from across the admin panel.">
          <ul className="space-y-3">
            {recentActivities.map((activity) => (
              <li key={activity.id} className="rounded-xl border border-slate-100 bg-surface-muted p-4">
                <div className="mb-2 flex items-center justify-between">
                  <Badge tone="brand" className="capitalize">
                    {activity.type}
                  </Badge>
                  <span className="text-xs text-ink-500">{activity.time}</span>
                </div>
                <p className="text-sm text-ink-700">{activity.text}</p>
              </li>
            ))}
          </ul>
        </Card>

        <Card title="Quick Actions" subtitle="Common admin tasks for faster management.">
          <div className="grid gap-3">
            <Button variant="secondary" onClick={() => router.push('/topics')}>
              Add New Topic
            </Button>
            <Button variant="secondary" onClick={() => router.push('/quizzes')}>
              Create Quiz
            </Button>
            <Button variant="secondary" onClick={() => router.push('/students')}>
              Review Student Progress
            </Button>
            <Button variant="secondary" onClick={() => router.push('/reports')}>
              Check Reports
            </Button>
          </div>
        </Card>
      </section>

      <Card title="Weekly Summary" subtitle="Performance snapshot for the current week.">
        <div className="grid gap-4 md:grid-cols-3">
          {weeklySummary.map((item) => (
            <div key={item.id} className="rounded-xl bg-brand-50 p-4">
              <p className="text-xs uppercase tracking-wide text-brand-700">{item.label}</p>
              <p className="mt-2 text-2xl font-bold text-ink-900">{item.value}</p>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

export default DashboardPage;
