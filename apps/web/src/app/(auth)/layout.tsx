import Link from 'next/link';
import type { ReactNode } from 'react';

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="relative isolate grid min-h-screen place-items-center px-4">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,rgba(163,230,53,0.18),transparent_55%)]"
      />
      <div className="w-full max-w-md">
        <Link href="/" className="mb-8 flex items-center justify-center gap-2 text-sm font-semibold text-ink-100">
          <span className="grid h-8 w-8 place-items-center rounded-lg border border-accent/40 bg-ink-900 shadow-glow">
            <svg viewBox="0 0 24 24" className="h-4 w-4 text-lime-400" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="3.2" />
              <path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2" strokeLinecap="round" />
            </svg>
          </span>
          ScreenCapture <span className="text-lime-400">Pro</span>
        </Link>
        <div className="surface p-8">{children}</div>
      </div>
    </main>
  );
}
