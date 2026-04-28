import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { mapProfile, PLAN_LIMITS } from '@screencapture/shared';
import { getServerSupabase } from '@/lib/supabase/server';
import { PricingCard } from '@/components/billing/PricingCard';

export const metadata: Metadata = { title: 'Settings' };

export default async function SettingsPage() {
  const supabase = getServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: profileRow } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single();
  const profile = profileRow ? mapProfile(profileRow) : null;
  const limit = profile ? PLAN_LIMITS[profile.plan].maxCaptures : 0;

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-10 px-5 py-8 sm:px-8">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight text-ink-100">Settings</h1>
        <p className="text-sm text-ink-300">Manage your account, plan, and the browser extension.</p>
      </header>

      <section id="account" className="surface flex flex-col gap-3 p-6">
        <h2 className="text-base font-semibold text-ink-100">Account</h2>
        <dl className="grid grid-cols-2 gap-y-2 text-sm">
          <dt className="text-ink-400">Email</dt>
          <dd className="text-ink-100">{profile?.email ?? user.email}</dd>
          <dt className="text-ink-400">Plan</dt>
          <dd className="text-ink-100 capitalize">{profile?.plan ?? 'free'}</dd>
          <dt className="text-ink-400">Captures used</dt>
          <dd className="text-ink-100">
            {profile?.captureCount ?? 0}
            {Number.isFinite(limit) ? ` / ${limit}` : ' (unlimited)'}
          </dd>
        </dl>
      </section>

      <section id="billing" className="flex flex-col gap-4">
        <header className="flex flex-col gap-1">
          <h2 className="text-base font-semibold text-ink-100">Billing</h2>
          <p className="text-sm text-ink-300">Upgrade or manage your subscription.</p>
        </header>
        <PricingCard
          currentPlan={profile?.plan ?? 'free'}
          periodEnd={profile?.currentPeriodEnd ?? null}
        />
      </section>

      <section id="extension" className="surface flex flex-col gap-3 p-6">
        <h2 className="text-base font-semibold text-ink-100">Browser extension</h2>
        <p className="text-sm text-ink-300">
          Install the ScreenCapture extension and sign in with the same account to start filling
          your library.
        </p>
        <ul className="flex list-disc flex-col gap-1 pl-5 text-sm text-ink-300">
          <li>Capture visible area: <kbd className="rounded border border-ink-700 bg-ink-850 px-1.5 py-0.5 font-mono text-[11px]">Ctrl + Shift + S</kbd></li>
          <li>Capture selection: <kbd className="rounded border border-ink-700 bg-ink-850 px-1.5 py-0.5 font-mono text-[11px]">Ctrl + Shift + X</kbd></li>
        </ul>
      </section>
    </div>
  );
}
