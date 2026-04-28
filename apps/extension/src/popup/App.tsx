import { useEffect, useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { useCapture } from '../hooks/useCapture';
import { LoginRoute } from './routes/LoginRoute';
import { CaptureRoute } from './routes/CaptureRoute';
import { TagRoute } from './routes/TagRoute';
import { Spinner } from './components/Spinner';

type View = 'capture' | 'tag';

export function App() {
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
