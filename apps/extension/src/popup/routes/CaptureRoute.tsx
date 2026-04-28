import { Button } from '../components/Button';
import { CaptureModeGrid } from '../components/CaptureModeGrid';
import { useCapture } from '../../hooks/useCapture';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../components/Toast';
import type { CaptureMode } from '@screencapture/shared';

interface CaptureRouteProps {
  onCaptured: () => void;
}

export function CaptureRoute({ onCaptured }: CaptureRouteProps) {
  const { user, signOut } = useAuth();
  const { trigger, pending, error, result } = useCapture();
  const toast = useToast();

  const handleSelect = async (mode: CaptureMode) => {
    await trigger(mode);
  };

  // When a result arrives, switch to tag view.
  if (result) {
    onCaptured();
  }

  return (
    <div className="flex h-full flex-col">
      <header className="flex items-center justify-between border-b border-ink-800/80 px-5 py-3">
        <div className="flex items-center gap-2">
          <span className="grid h-7 w-7 place-items-center rounded-lg border border-accent/40 bg-ink-900">
            <svg viewBox="0 0 24 24" className="h-4 w-4 text-lime-400" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="3.2" />
              <path d="M5 7h2l1.5-2h7L17 7h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2z" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          <div className="flex flex-col leading-tight">
            <span className="text-sm font-semibold text-ink-100">ScreenCapture</span>
            <span className="text-[10px] uppercase tracking-wider text-ink-400">{user?.email ?? 'Pro'}</span>
          </div>
        </div>
        <button
          type="button"
          onClick={async () => {
            try {
              await signOut();
              toast.info('Signed out');
            } catch (err) {
              toast.error((err as Error).message);
            }
          }}
          aria-label="Sign out"
          className="rounded-md p-1.5 text-ink-300 hover:bg-ink-800 hover:text-ink-100"
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </header>

      <div className="flex flex-col gap-4 p-5">
        <div>
          <h2 className="text-sm font-semibold text-ink-100">New capture</h2>
          <p className="mt-0.5 text-xs text-ink-300">Pick a capture mode to get started.</p>
        </div>

        <CaptureModeGrid onSelect={handleSelect} busy={pending} />

        {error && (
          <div role="alert" className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300">
            {error}
          </div>
        )}

        <div className="rounded-lg border border-ink-800/80 bg-ink-900/60 px-3 py-2.5 text-[11px] text-ink-300">
          <div className="font-medium text-ink-200">Shortcuts</div>
          <div className="mt-1 flex items-center justify-between">
            <span>Visible</span>
            <kbd className="rounded border border-ink-700 bg-ink-850 px-1.5 py-0.5 font-mono text-[10px]">⌃⇧S</kbd>
          </div>
          <div className="mt-0.5 flex items-center justify-between">
            <span>Selection</span>
            <kbd className="rounded border border-ink-700 bg-ink-850 px-1.5 py-0.5 font-mono text-[10px]">⌃⇧X</kbd>
          </div>
        </div>

        <Button
          variant="ghost"
          fullWidth
          onClick={() => chrome.tabs.create({ url: import.meta.env.VITE_APP_URL ?? 'http://localhost:3000/gallery' })}
        >
          Open gallery →
        </Button>
      </div>
    </div>
  );
}
