import { Button } from '@/components/ui/Button';
import Link from 'next/link';

export function EmptyState({ filtered = false }: { filtered?: boolean }) {
  return (
    <div className="surface flex flex-col items-center gap-3 px-6 py-16 text-center">
      <span className="grid h-14 w-14 place-items-center rounded-2xl border border-accent/30 bg-accent/10 text-lime-400">
        <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.6">
          <path d="M5 7h2l1.5-2h7L17 7h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2z" strokeLinejoin="round" />
          <circle cx="12" cy="13" r="3.4" />
        </svg>
      </span>
      <h2 className="text-lg font-semibold text-ink-100">
        {filtered ? 'No matches' : 'Your library is empty'}
      </h2>
      <p className="max-w-sm text-sm text-ink-300">
        {filtered
          ? 'Try a different search, folder, or tag.'
          : 'Install the ScreenCapture browser extension and start capturing — it lands here automatically.'}
      </p>
      {!filtered && (
        <div className="mt-2 flex gap-2">
          <Link href="/settings#extension">
            <Button variant="primary">Install the extension</Button>
          </Link>
        </div>
      )}
    </div>
  );
}
