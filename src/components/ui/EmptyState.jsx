import Button from './Button';

function EmptyState({ title, description, actionLabel, onAction }) {
  return (
    <div className="panel-surface flex min-h-56 flex-col items-center justify-center p-8 text-center">
      <p className="text-lg font-semibold text-ink-900">{title}</p>
      <p className="mt-2 max-w-md text-sm text-ink-500">{description}</p>
      {actionLabel && (
        <Button className="mt-5" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </div>
  );
}

export default EmptyState;
