import Link from 'next/link';
import { Button } from '@/components/ui/Button';

const FEATURES = [
  {
    title: 'Capture, your way',
    body: 'Visible area, full page (scroll-and-stitch), or precise selection — straight from your toolbar.',
  },
  {
    title: 'Tag in seconds',
    body: 'A focused popup lets you title, tag, and file each capture before it leaves your screen.',
  },
  {
    title: 'A gallery, finally',
    body: 'A Pinterest-style library that lazy-loads thumbnails and remembers exactly where you left off.',
  },
  {
    title: 'Yours, privately',
    body: 'Stored on Supabase Storage with row-level security. You control sharing — by link, on demand.',
  },
];

export default function LandingPage() {
  return (
    <main className="relative isolate min-h-screen overflow-hidden">
      <BackgroundGrid />

      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <Link href="/" className="flex items-center gap-2 text-sm font-semibold text-ink-100">
          <Logo />
          <span>ScreenCapture <span className="text-lime-400">Pro</span></span>
        </Link>
        <nav className="flex items-center gap-2">
          <Link href="/login">
            <Button variant="ghost" size="sm">Sign in</Button>
          </Link>
          <Link href="/signup">
            <Button size="sm">Get started</Button>
          </Link>
        </nav>
      </header>

      <section className="mx-auto max-w-6xl px-6 pb-20 pt-16 sm:pt-24">
        <div className="flex flex-col items-start gap-6">
          <span className="inline-flex items-center gap-2 rounded-full border border-accent/30 bg-accent/10 px-3 py-1 text-xs font-medium text-lime-400">
            <span className="h-1.5 w-1.5 rounded-full bg-lime-400" />
            v0.1 — Public preview
          </span>
          <h1 className="max-w-3xl text-4xl font-semibold leading-tight tracking-tight text-ink-100 sm:text-6xl">
            Your screenshots,
            <br />
            <span className="gradient-text">organized like a portfolio.</span>
          </h1>
          <p className="max-w-2xl text-base text-ink-300 sm:text-lg">
            ScreenCapture Pro is a browser extension and a web app for designers, researchers, and
            engineers who collect more than they save. Capture, tag, find — fast.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <Link href="/signup">
              <Button size="lg">Start free — 50 captures</Button>
            </Link>
            <Link href="/login">
              <Button variant="outline" size="lg">I have an account</Button>
            </Link>
          </div>
          <p className="text-xs text-ink-400">No credit card required · Pro plan unlocks unlimited captures.</p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 pb-24">
        <div className="grid gap-4 sm:grid-cols-2">
          {FEATURES.map((f) => (
            <div key={f.title} className="surface p-6 transition hover:border-accent/40">
              <h3 className="text-base font-semibold text-ink-100">{f.title}</h3>
              <p className="mt-2 text-sm text-ink-300">{f.body}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="border-t border-ink-800/80">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6 text-xs text-ink-400">
          <span>© {new Date().getFullYear()} ScreenCapture Pro</span>
          <span>Built with Next.js, Supabase, and Tailwind.</span>
        </div>
      </footer>
    </main>
  );
}

function BackgroundGrid() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(163,230,53,0.18),transparent_55%)]" />
      <div
        className="absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            'linear-gradient(to right, #fff 1px, transparent 1px), linear-gradient(to bottom, #fff 1px, transparent 1px)',
          backgroundSize: '48px 48px',
          maskImage:
            'radial-gradient(ellipse at center, #000 30%, transparent 75%)',
        }}
      />
    </div>
  );
}

function Logo() {
  return (
    <span className="grid h-8 w-8 place-items-center rounded-lg border border-accent/40 bg-ink-900 shadow-glow">
      <svg viewBox="0 0 24 24" className="h-4 w-4 text-lime-400" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2" strokeLinecap="round" />
        <circle cx="12" cy="12" r="3.2" />
      </svg>
    </span>
  );
}
