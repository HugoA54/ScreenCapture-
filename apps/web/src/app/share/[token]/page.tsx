import { notFound } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import {
  STORAGE_BUCKETS,
  formatRelativeTime,
  mapScreenshot,
} from '@screencapture/shared';
import { getServiceRoleSupabase } from '@/lib/supabase/server';

interface SharePageProps {
  params: { token: string };
}

export const dynamic = 'force-dynamic';

export default async function SharePage({ params }: SharePageProps) {
  const supabase = getServiceRoleSupabase();

  const { data: link, error: linkErr } = await supabase
    .from('share_links')
    .select('screenshot_id, expires_at')
    .eq('token', params.token)
    .maybeSingle();

  if (linkErr) {
    console.error('[share] share_links query failed:', linkErr);
    notFound();
  }
  if (!link) {
    console.warn('[share] no share_link row for token:', params.token);
    notFound();
  }
  if (link.expires_at && new Date(link.expires_at) < new Date()) {
    console.warn('[share] token expired:', params.token);
    notFound();
  }

  const { data: row, error: rowErr } = await supabase
    .from('screenshots')
    .select('*')
    .eq('id', link.screenshot_id)
    .maybeSingle();

  if (rowErr) {
    console.error('[share] screenshots query failed:', rowErr);
    notFound();
  }
  if (!row) {
    console.warn('[share] screenshot row missing for share:', link.screenshot_id);
    notFound();
  }

  const screenshot = mapScreenshot(row);

  const { data: signed } = await supabase.storage
    .from(STORAGE_BUCKETS.screenshots)
    .createSignedUrl(screenshot.storagePath, 60 * 60);

  const aspect =
    screenshot.width && screenshot.height ? screenshot.width / screenshot.height : 16 / 9;

  return (
    <main className="min-h-screen bg-ink-950">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-6 py-5">
        <Link href="/" className="text-sm font-semibold text-ink-100">
          ScreenCapture <span className="text-lime-400">Pro</span>
        </Link>
        <span className="text-xs text-ink-400">
          shared · {formatRelativeTime(screenshot.createdAt)}
        </span>
      </header>

      <section className="mx-auto max-w-5xl px-6 pb-16">
        <h1 className="mb-4 text-xl font-semibold text-ink-100">{screenshot.title}</h1>
        <div className="relative w-full overflow-hidden rounded-2xl border border-ink-800 bg-ink-900 shadow-card" style={{ aspectRatio: `${aspect}` }}>
          {signed?.signedUrl && (
            <Image
              src={signed.signedUrl}
              alt={screenshot.title}
              fill
              sizes="(min-width: 1024px) 960px, 100vw"
              className="object-contain"
              priority
            />
          )}
        </div>
        {screenshot.note && (
          <p className="mt-6 whitespace-pre-wrap rounded-xl border border-ink-800 bg-ink-900 p-4 text-sm text-ink-200">
            {screenshot.note}
          </p>
        )}
      </section>
    </main>
  );
}
