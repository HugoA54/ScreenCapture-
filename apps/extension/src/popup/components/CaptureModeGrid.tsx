import type { CaptureMode } from '@screencapture/shared';
import clsx from 'clsx';

interface ModeOption {
  mode: CaptureMode;
  label: string;
  hint: string;
  icon: JSX.Element;
}

const OPTIONS: ModeOption[] = [
  {
    mode: 'visible',
    label: 'Visible area',
    hint: 'Capture what you see',
    icon: (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.6">
        <rect x="3" y="5" width="18" height="14" rx="2.5" />
        <path d="M7 9h10M7 13h6" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    mode: 'full',
    label: 'Full page',
    hint: 'Stitch the whole scroll',
    icon: (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.6">
        <rect x="5" y="3" width="14" height="18" rx="2.5" />
        <path d="M9 8h6M9 12h6M9 16h4" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    mode: 'selection',
    label: 'Selection',
    hint: 'Drag to crop',
    icon: (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.6">
        <path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3" strokeLinecap="round" />
        <rect x="9" y="9" width="6" height="6" rx="1" fill="currentColor" fillOpacity="0.15" />
      </svg>
    ),
  },
];

interface CaptureModeGridProps {
  onSelect: (mode: CaptureMode) => void;
  busy?: CaptureMode | null;
  disabled?: boolean;
}

export function CaptureModeGrid({ onSelect, busy, disabled }: CaptureModeGridProps) {
  return (
    <div className="grid grid-cols-1 gap-2">
      {OPTIONS.map((opt) => {
        const isBusy = busy === opt.mode;
        return (
          <button
            key={opt.mode}
            type="button"
            disabled={disabled || Boolean(busy)}
            onClick={() => onSelect(opt.mode)}
            aria-label={`Capture ${opt.label}`}
            className={clsx(
              'group flex items-center gap-3 rounded-xl border border-ink-700 bg-ink-850/80 px-3.5 py-3 text-left',
              'transition-all hover:border-accent hover:bg-ink-800 hover:shadow-glow',
              'disabled:cursor-not-allowed disabled:opacity-60',
              isBusy && 'border-accent shadow-glow',
            )}
          >
            <span
              className={clsx(
                'grid h-9 w-9 place-items-center rounded-lg border border-ink-700 bg-ink-900 text-ink-200',
                'group-hover:border-accent/50 group-hover:text-lime-400',
                isBusy && 'border-accent/60 text-lime-400',
              )}
            >
              {isBusy ? (
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
              ) : (
                opt.icon
              )}
            </span>
            <span className="flex-1">
              <span className="block text-sm font-semibold text-ink-100">{opt.label}</span>
              <span className="block text-xs text-ink-300">{opt.hint}</span>
            </span>
            <svg
              viewBox="0 0 24 24"
              className="h-4 w-4 text-ink-400 transition group-hover:translate-x-0.5 group-hover:text-lime-400"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M9 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        );
      })}
    </div>
  );
}
