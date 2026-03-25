import { Card, PageHeader, StatCard } from '../../components/ui';
import { dashboardStats } from '../../data';

const usersTrend = [1880, 1970, 2110, 2240, 2380, 2520, 2690, 2840];
const topicsTrend = [64, 72, 81, 90, 99, 108, 118, 128];
const monthLabels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug'];

function LineChart({ data, strokeColor, areaColor, xLabels = monthLabels }) {
  const width = 580;
  const height = 240;
  const padding = { top: 18, right: 18, bottom: 56, left: 68 };
  const minValue = Math.min(...data);
  const maxValue = Math.max(...data);
  const range = Math.max(1, maxValue - minValue);
  const stepX = (width - padding.left - padding.right) / (data.length - 1);
  const chartHeight = height - padding.top - padding.bottom;

  const points = data
    .map((value, index) => {
      const x = padding.left + index * stepX;
      const y = height - padding.bottom - ((value - minValue) / range) * chartHeight;
      return `${x},${y}`;
    })
    .join(' ');

  const area = `${padding.left},${height - padding.bottom} ${points} ${width - padding.right},${height - padding.bottom}`;
  const lastX = padding.left + (data.length - 1) * stepX;
  const lastY =
    height - padding.bottom - ((data[data.length - 1] - minValue) / range) * chartHeight;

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
            <line key={row} x1={padding.left} y1={y} x2={width - padding.right} y2={y} stroke="currentColor" />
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
        {xLabels.map((label, index) => {
          const x = padding.left + index * stepX;
          return (
            <text key={`x-${label}`} x={x} y={height - 24} textAnchor="middle">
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
      <text x={width / 2} y={height - 6} textAnchor="middle" className="fill-slate-500 text-[11px] font-bold uppercase tracking-[0.14em]">
        Monthly
      </text>
      <text
        x={16}
        y={height / 2}
        textAnchor="middle"
        transform={`rotate(-90 16 ${height / 2})`}
        className="fill-slate-500 text-[11px] font-bold uppercase tracking-[0.14em]"
      >
        Yearly
      </text>
    </svg>
  );
}

function DashboardPage() {
  return (
    <div>
      <PageHeader
        title="Dashboard"
        subtitle="Core growth metrics with a focused visual overview."
      />

      <section className="mb-5 grid gap-4 sm:grid-cols-2">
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
      </section>

      <section className="grid gap-5 xl:grid-cols-2">
        <Card title="Registered Users Trend" subtitle="Growth trajectory over recent periods">
          <div className="rounded-xl bg-gradient-to-br from-emerald-50 to-white p-2">
            <LineChart data={usersTrend} strokeColor="#059669" areaColor="usersArea" />
          </div>
        </Card>

        <Card title="Topics Added Trend" subtitle="Topic publishing trend over recent periods">
          <div className="rounded-xl bg-gradient-to-br from-brand-50 to-white p-2">
            <LineChart data={topicsTrend} strokeColor="#27935d" areaColor="topicsArea" />
          </div>
        </Card>
      </section>
    </div>
  );
}

export default DashboardPage;
