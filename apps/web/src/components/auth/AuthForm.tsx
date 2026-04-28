'use client';

import { useState, type FormEvent } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useToast } from '@/components/ui/Toast';
import { getBrowserSupabase } from '@/lib/supabase/browser';

interface AuthFormProps {
  mode: 'signin' | 'signup';
}

export function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();
  const search = useSearchParams();
  const next = search.get('next') ?? '/gallery';
  const toast = useToast();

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
    setErrors({});
    const supabase = getBrowserSupabase();

    try {
      if (mode === 'signin') {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        toast.success('Welcome back');
      } else {
        const { data, error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        if (!data.session) {
          toast.info('Check your inbox to confirm your email.');
          setSubmitting(false);
          return;
        }
        toast.success('Account created');
      }
      router.push(next);
      router.refresh();
    } catch (err) {
      const message = (err as Error).message ?? 'Authentication failed';
      setErrors({ root: message });
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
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
        <p
          role="alert"
          className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300"
        >
          {errors.root}
        </p>
      )}

      <Button type="submit" loading={submitting} fullWidth size="lg">
        {mode === 'signin' ? 'Sign in' : 'Create account'}
      </Button>

      <p className="text-center text-xs text-ink-400">
        {mode === 'signin' ? (
          <>
            New here?{' '}
            <Link href="/signup" className="text-lime-400 hover:underline">
              Create an account
            </Link>
          </>
        ) : (
          <>
            Already have one?{' '}
            <Link href="/login" className="text-lime-400 hover:underline">
              Sign in
            </Link>
          </>
        )}
      </p>
    </form>
  );
}
