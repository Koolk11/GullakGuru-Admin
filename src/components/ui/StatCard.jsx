import Card from './Card';
import Badge from './Badge';

function StatCard({ title, value, hint, tone = 'brand' }) {
  return (
    <Card className="p-4 sm:p-5">
      <p className="text-sm text-ink-500">{title}</p>
      <p className="mt-2 text-3xl font-bold text-ink-900">{value}</p>
      {hint && (
        <div className="mt-3">
          <Badge tone={tone}>{hint}</Badge>
        </div>
      )}
    </Card>
  );
}

export default StatCard;
