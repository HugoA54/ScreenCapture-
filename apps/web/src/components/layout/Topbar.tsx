'use client';

import { useRouter } from 'next/navigation';
import { useUser } from '@/hooks/useUser';
import { Button } from '@/components/ui/Button';
import { getBrowserSupabase } from '@/lib/supabase/browser';
import { useToast } from '@/components/ui/Toast';
import { PLAN_LIMITS } from '@screencapture/shared';

export function Topbar() {
  const { profile } = useUser();
  const router = useRouter();
  const toast = useToast();

  const onSignOut = async () => {
    try {
      await getBrowserSupabase().auth.signOut();
      toast.info('Signed out');
      router.push('/');
      router.refresh();
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  const limit = profile ? PLAN_LIMITS[profile.plan].maxCaptures : 0;
  const usagePct = profile && Number.isFinite(limit)
    ? Math.min(100, Math.round((profile.captureCount / Math.max(1, limit)) * 100))
    : 0;

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-ink-800/80 bg-ink-950/80 px-5 backdrop-blur">
      <div className="flex items-center gap-3">
        <h1 className="text-base font-semibold text-ink-100">Library</h1>
        {profile && profile.plan === 'free' && (
          <span
            className="hidden items-center gap-2 rounded-full border border-ink-700 bg-ink-900 px-3 py-1 text-xs text-ink-300 sm:inline-flex"
            aria-label={`${profile.captureCount} of ${limit} free captures used`}
          >
            <span className="h-1.5 w-16 overflow-hidden rounded-full bg-ink-800">
              <span
                className="block h-full bg-lime-500 transition-all"
                style={{ width: `${usagePct}%` }}
              />
            </span>
            <span>{profile.captureCount}/{limit}</span>
          </span>
        )}
      </div>

      <div className="flex items-center gap-2">
        {profile && profile.plan === 'free' && (
          <Button size="sm" onClick={() => router.push('/settings#billing')}>
            Upgrade to Pro
          </Button>
        )}
        <div className="flex items-center gap-2 rounded-full border border-ink-800 bg-ink-900 py-1 pl-1 pr-2 text-xs text-ink-200">
          <span className="grid h-7 w-7 place-items-center rounded-full bg-accent/15 text-lime-400">
            {profile?.email?.charAt(0).toUpperCase() ?? '·'}
          </span>
          <span className="hidden max-w-[160px] truncate sm:inline">{profile?.email}</span>
        </div>
        <Button variant="ghost" size="sm" onClick={onSignOut} aria-label="Sign out">
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </Button>
      </div>
    </header>
  );
}
