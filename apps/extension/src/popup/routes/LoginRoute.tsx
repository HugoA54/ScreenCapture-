import { useState, type FormEvent } from 'react';
import { Button } from '../components/Button';
import { Input } from '../components/Input';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../components/Toast';

export function LoginRoute() {
  const { signInWithPassword, signUp } = useAuth();
  const toast = useToast();
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string; root?: string }>({});

  const validate = (): boolean => {
    const next: typeof errors = {};
    if (!/^\S+@\S+\.\S+$/.test(email)) next.email = 'Enter a valid email address';
    if (password.length < 8) next.password = 'Password must be at least 8 characters';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!validate() || submitting) return;
    setSubmitting(true);
    try {
      if (mode === 'signin') {
        await signInWithPassword(email, password);
        toast.success('Welcome back');
      } else {
        const { needsConfirmation } = await signUp(email, password);
        if (needsConfirmation) {
          toast.info('Check your inbox to confirm your email');
        } else {
          toast.success('Account created');
        }
      }
    } catch (err) {
      const message = (err as Error).message ?? 'Authentication failed';
      setErrors({ root: message });
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col gap-5 p-5">
      <header className="flex flex-col items-center gap-2 pt-2">
        <Logo />
        <h1 className="text-base font-semibold tracking-tight text-ink-100">
          {mode === 'signin' ? 'Sign in to ScreenCapture' : 'Create your account'}
        </h1>
        <p className="text-xs text-ink-300">
          Capture, tag, and sync — your private cloud library.
        </p>
      </header>

      <form onSubmit={onSubmit} className="flex flex-col gap-3" noValidate>
        <Input
          label="Email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={errors.email}
          placeholder="you@domain.com"
        />
        <Input
          label="Password"
          type="password"
          autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
          required
          minLength={8}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errors.password}
          placeholder="••••••••"
        />

        {errors.root && (
          <p role="alert" className="rounded-md border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300">
            {errors.root}
          </p>
        )}

        <Button type="submit" loading={submitting} fullWidth size="lg">
          {mode === 'signin' ? 'Sign in' : 'Create account'}
        </Button>
      </form>

      <div className="flex items-center justify-center text-xs text-ink-400">
        <button
          type="button"
          onClick={() => {
            setErrors({});
            setMode((m) => (m === 'signin' ? 'signup' : 'signin'));
          }}
          className="rounded px-1 text-ink-200 hover:text-lime-400"
        >
          {mode === 'signin' ? 'New here? Create an account' : 'Already have one? Sign in'}
        </button>
      </div>
    </div>
  );
}

function Logo() {
  return (
    <span className="grid h-10 w-10 place-items-center rounded-xl border border-accent/40 bg-ink-900 shadow-glow">
      <svg viewBox="0 0 24 24" className="h-5 w-5 text-lime-400" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2" strokeLinecap="round" />
        <circle cx="12" cy="12" r="3.2" />
      </svg>
    </span>
  );
}
