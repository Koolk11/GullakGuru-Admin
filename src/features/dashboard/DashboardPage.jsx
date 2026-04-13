'use client';

import { useEffect, useMemo, useState } from 'react';
import { Card, PageHeader, PageLoader, StatCard } from '../../components/ui';
import { fetchAdminDashboard } from '../../services/dashboardApi';

const EMPTY_DASHBOARD = {
  stats: {
    totalUsers: 0,
    totalTopics: 0,
    usersGrowthPercentThisMonth: 0,
    topicsAddedThisWeek: 0
  },
  trends: {
    users: {
      monthly: { labels: [], values: [] },
      yearly: { labels: [], values: [] }
    },
    topics: {
      monthly: { labels: [], values: [] },
      yearly: { labels: [], values: [] }
    }
  }
};

const PERIOD_OPTIONS = [
  { id: 'monthly', label: 'Monthly' },
  { id: 'yearly', label: 'Yearly' }
];

function LineChart({ data, labels, strokeColor, areaColor, xAxisLabel, yAxisLabel }) {
  const safeData = Array.isArray(data) && data.length ? data : [0];
  const safeLabels =
    Array.isArray(labels) && labels.length === safeData.length
      ? labels
      : safeData.map((_, index) => String(index + 1));

  const width = 580;
  const height = 240;
  const padding = { top: 18, right: 18, bottom: 56, left: 68 };
  const minValue = Math.min(...safeData);
  const maxValue = Math.max(...safeData);
  const range = Math.max(1, maxValue - minValue);
  const stepX =
    safeData.length > 1 ? (width - padding.left - padding.right) / (safeData.length - 1) : 0;
  const chartHeight = height - padding.top - padding.bottom;

  const points = safeData
    .map((value, index) => {
      const x = padding.left + index * stepX;
      const y = height - padding.bottom - ((value - minValue) / range) * chartHeight;
      return `${x},${y}`;
    })
    .join(' ');

  const area = `${padding.left},${height - padding.bottom} ${points} ${width - padding.right},${height - padding.bottom}`;
  const lastX = padding.left + (safeData.length - 1) * stepX;
  const lastY =
    height - padding.bottom - ((safeData[safeData.length - 1] - minValue) / range) * chartHeight;

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="h-52 w-full">
      <defs>
        <linearGradient id={areaColor} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="currentColor" stopOpacity="0.35" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0.03" />
        </linearGradient>
      </defs>
      <g className="text-slate-200">
        {[0, 1, 2, 3].map((row) => {
          const y = padding.top + (chartHeight / 3) * row;
          return (
            <line
              key={row}
              x1={padding.left}
              y1={y}
              x2={width - padding.right}
              y2={y}
              stroke="currentColor"
            />
          );
        })}
      </g>
      <g className="fill-slate-400 text-[11px] font-semibold">
        {[0, 1, 2, 3].map((row) => {
          const y = padding.top + (chartHeight / 3) * row + 4;
          const value = Math.round(maxValue - (range / 3) * row);
          return (
            <text key={`y-${row}`} x={padding.left - 10} y={y} textAnchor="end">
              {value}
            </text>
          );
        })}
      </g>
      <g className="fill-slate-400 text-[11px] font-semibold">
        {safeLabels.map((label, index) => {
          const x = padding.left + index * stepX;
          return (
            <text key={`x-${label}-${index}`} x={x} y={height - 24} textAnchor="middle">
              {label}
            </text>
          );
        })}
      </g>
      <g style={{ color: strokeColor }}>
        <polygon points={area} fill={`url(#${areaColor})`} />
        <polyline
          points={points}
          fill="none"
          stroke="currentColor"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx={lastX} cy={lastY} r="6" fill="currentColor" />
        <circle cx={lastX} cy={lastY} r="11" fill="currentColor" opacity="0.18" />
      </g>
      <text
        x={width / 2}
        y={height - 6}
        textAnchor="middle"
        className="fill-slate-500 text-[11px] font-bold uppercase tracking-[0.14em]"
      >
        {xAxisLabel}
      </text>
      <text
        x={16}
        y={height / 2}
        textAnchor="middle"
        transform={`rotate(-90 16 ${height / 2})`}
        className="fill-slate-500 text-[11px] font-bold uppercase tracking-[0.14em]"
      >
        {yAxisLabel}
      </text>
    </svg>
  );
}

function DashboardPage() {
  const [period, setPeriod] = useState('monthly');
  const [dashboard, setDashboard] = useState(EMPTY_DASHBOARD);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let isCancelled = false;

    const loadDashboard = async () => {
      setIsLoading(true);
      setError('');
      try {
        const result = await fetchAdminDashboard();
        if (!isCancelled) {
          setDashboard({
            stats: result.stats || EMPTY_DASHBOARD.stats,
            trends: result.trends || EMPTY_DASHBOARD.trends
          });
        }
      } catch (loadError) {
        if (!isCancelled) {
          setDashboard(EMPTY_DASHBOARD);
          setError(loadError.message || 'Unable to load dashboard data.');
        }
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    };

    loadDashboard();
    return () => {
      isCancelled = true;
    };
  }, []);

  const usersTrend = useMemo(
    () => dashboard.trends?.users?.[period] || EMPTY_DASHBOARD.trends.users.monthly,
    [dashboard, period]
  );
  const topicsTrend = useMemo(
    () => dashboard.trends?.topics?.[period] || EMPTY_DASHBOARD.trends.topics.monthly,
    [dashboard, period]
  );

  const usersGrowthHint = useMemo(() => {
    const growth = Number(dashboard.stats?.usersGrowthPercentThisMonth || 0);
    const sign = growth > 0 ? '+' : '';
    return `${sign}${growth.toFixed(1)}% this month`;
  }, [dashboard.stats?.usersGrowthPercentThisMonth]);

  const topicsThisWeekHint = useMemo(() => {
    const count = Number(dashboard.stats?.topicsAddedThisWeek || 0);
    const sign = count > 0 ? '+' : '';
    return `${sign}${count} this week`;
  }, [dashboard.stats?.topicsAddedThisWeek]);

  if (isLoading) {
    return <PageLoader label="Loading dashboard" />;
  }

  return (
    <div>
      <PageHeader title="Dashboard" subtitle="Core growth metrics with a focused visual overview." />

      {error ? (
        <Card className="mb-4 border-red-200 bg-red-50/70 p-3 text-sm font-medium text-red-700">
          {error}
        </Card>
      ) : null}

      <section className="mb-5 grid gap-4 sm:grid-cols-2">
        <StatCard
          title="Registered Users"
          value={Number(dashboard.stats?.totalUsers || 0).toLocaleString()}
          hint={usersGrowthHint}
          tone="success"
        />
        <StatCard
          title="Topics Added"
          value={Number(dashboard.stats?.totalTopics || 0).toLocaleString()}
          hint={topicsThisWeekHint}
          tone="brand"
        />
      </section>

      <Card className="mb-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-ink-900">Trend Period</p>
            <p className="text-xs text-ink-500">Switch both graphs between monthly and yearly growth.</p>
          </div>
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
            {PERIOD_OPTIONS.map((option) => {
              const isActive = option.id === period;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setPeriod(option.id)}
                  className={`rounded-lg px-3 py-1.5 text-sm font-semibold transition ${
                    isActive ? 'bg-brand-600 text-white' : 'text-ink-600 hover:bg-slate-100'
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>
      </Card>

      <section className="grid gap-5 xl:grid-cols-2">
        <Card
          title="Registered Users Trend"
          subtitle={`Growth trajectory over recent ${period === 'monthly' ? 'months' : 'years'}`}
        >
          <div className="rounded-xl bg-gradient-to-br from-emerald-50 to-white p-2">
            <LineChart
              data={usersTrend.values}
              labels={usersTrend.labels}
              strokeColor="#059669"
              areaColor={`usersArea-${period}`}
              xAxisLabel={period}
              yAxisLabel="Users"
            />
          </div>
        </Card>

        <Card
          title="Topics Added Trend"
          subtitle={`Topic publishing trend over recent ${period === 'monthly' ? 'months' : 'years'}`}
        >
          <div className="rounded-xl bg-gradient-to-br from-brand-50 to-white p-2">
            <LineChart
              data={topicsTrend.values}
              labels={topicsTrend.labels}
              strokeColor="#27935d"
              areaColor={`topicsArea-${period}`}
              xAxisLabel={period}
              yAxisLabel="Topics"
            />
          </div>
        </Card>
      </section>
    </div>
  );
}

export default DashboardPage;
