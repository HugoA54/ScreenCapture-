import { useEffect, useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { useCapture } from '../hooks/useCapture';
import { isSupabaseConfigured } from '../lib/supabase';
import { LoginRoute } from './routes/LoginRoute';
import { CaptureRoute } from './routes/CaptureRoute';
import { TagRoute } from './routes/TagRoute';
import { Spinner } from './components/Spinner';

type View = 'capture' | 'tag';

export function App() {
  if (!isSupabaseConfigured()) {
    return (
      <div className="flex min-h-[480px] flex-col items-center justify-center gap-3 bg-ink-950 p-6 text-center">
        <span className="grid h-10 w-10 place-items-center rounded-xl border border-red-500/40 bg-red-500/10 text-red-400">
          !
        </span>
        <h1 className="text-sm font-semibold text-ink-100">Configuration missing</h1>
        <p className="text-xs text-ink-300">
          The extension was built without Supabase credentials. Add{' '}
          <code className="rounded bg-ink-800 px-1 py-0.5 font-mono text-[11px]">
            VITE_SUPABASE_URL
          </code>{' '}
          and{' '}
          <code className="rounded bg-ink-800 px-1 py-0.5 font-mono text-[11px]">
            VITE_SUPABASE_ANON_KEY
          </code>{' '}
          to <code className="font-mono text-[11px]">.env</code> at the repo root, then run{' '}
          <code className="font-mono text-[11px]">pnpm build:ext</code> and reload the extension.
        </p>
      </div>
    );
  }

  const { status } = useAuth();
  const { result, reset } = useCapture();
  const [view, setView] = useState<View>('capture');

  useEffect(() => {
    setView(result ? 'tag' : 'capture');
  }, [result]);

  if (status === 'loading') {
    return (
      <div className="grid min-h-[480px] place-items-center bg-ink-950">
        <Spinner />
      </div>
    );
  }

  if (status === 'anonymous') {
    return <LoginRoute />;
  }

  if (view === 'tag' && result) {
    return (
      <TagRoute
        capture={result}
        onDiscard={() => {
          void reset();
        }}
        onSaved={() => {
          void reset();
        }}
      />
    );
  }

  return (
    <CaptureRoute
      onCaptured={() => {
        setView('tag');
      }}
    />
  );
}
