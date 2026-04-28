import { cn } from '@/lib/utils';

export interface TagPillProps {
  label: string;
  active?: boolean;
  onClick?: () => void;
  removable?: boolean;
  onRemove?: () => void;
}

export function TagPill({ label, active, onClick, removable, onRemove }: TagPillProps) {
  const Comp = onClick ? 'button' : 'span';
  return (
    <Comp
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium transition',
        active
          ? 'border-accent/60 bg-accent/15 text-lime-400'
          : 'border-ink-700 bg-ink-850 text-ink-200 hover:border-ink-500',
      )}
    >
      <span>#{label}</span>
      {removable && (
        <button
          type="button"
          aria-label={`Remove ${label}`}
          onClick={(e) => {
            e.stopPropagation();
            onRemove?.();
          }}
          className="ml-0.5 text-ink-400 hover:text-red-400"
        >
          ×
        </button>
      )}
    </Comp>
  );
}
