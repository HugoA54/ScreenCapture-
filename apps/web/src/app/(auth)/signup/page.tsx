import { Suspense } from 'react';
import type { Metadata } from 'next';
import { AuthForm } from '@/components/auth/AuthForm';

export const metadata: Metadata = { title: 'Create your account' };

export default function SignupPage() {
  return (
    <>
      <div className="mb-6 flex flex-col gap-1">
        <h1 className="text-xl font-semibold text-ink-100">Create your account</h1>
        <p className="text-sm text-ink-300">Free for up to 50 captures. Upgrade anytime.</p>
      </div>
      <Suspense fallback={null}>
        <AuthForm mode="signup" />
      </Suspense>
    </>
  );
}
