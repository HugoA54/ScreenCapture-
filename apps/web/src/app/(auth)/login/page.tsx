import { Suspense } from 'react';
import type { Metadata } from 'next';
import { AuthForm } from '@/components/auth/AuthForm';

export const metadata: Metadata = { title: 'Sign in' };

export default function LoginPage() {
  return (
    <>
      <div className="mb-6 flex flex-col gap-1">
        <h1 className="text-xl font-semibold text-ink-100">Welcome back</h1>
        <p className="text-sm text-ink-300">Sign in to your ScreenCapture library.</p>
      </div>
      <Suspense fallback={null}>
        <AuthForm mode="signin" />
      </Suspense>
    </>
  );
}
