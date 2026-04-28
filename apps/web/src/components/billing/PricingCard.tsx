'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { cn } from '@/lib/utils';

interface PricingCardProps {
  currentPlan: 'free' | 'pro';
  periodEnd: string | null;
}

export function PricingCard({ currentPlan, periodEnd }: PricingCardProps) {
  const toast = useToast();
  const [busy, setBusy] = useState<'checkout' | 'portal' | null>(null);

  const startCheckout = async () => {
    setBusy('checkout');
    try {
      const res = await fetch('/api/stripe/checkout', { method: 'POST' });
      const data = await res.json();
      if (!res.ok || !data.url) throw new Error(data.error ?? 'Checkout failed');
      window.location.href = data.url;
    } catch (err) {
      toast.error((err as Error).message);
      setBusy(null);
    }
  };

  const openPortal = async () => {
    setBusy('portal');
    try {
      const res = await fetch('/api/stripe/portal', { method: 'POST' });
      const data = await res.json();
      if (!res.ok || !data.url) throw new Error(data.error ?? 'Portal unavailable');
      window.location.href = data.url;
    } catch (err) {
      toast.error((err as Error).message);
      setBusy(null);
    }
  };

  const isPro = currentPlan === 'pro';

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Plan
        name="Free"
        price="$0"
        active={!isPro}
        bullets={['50 captures included', 'Up to 3 folders', 'Web gallery & sharing']}
        cta={null}
      />
      <Plan
        name="Pro"
        price="$6"
        suffix="/ month"
        active={isPro}
        highlighted
        bullets={['Unlimited captures', 'Unlimited folders', 'Priority support']}
        cta={
          isPro ? (
            <Button variant="outline" loading={busy === 'portal'} onClick={openPortal}>
              Manage subscription
            </Button>
          ) : (
            <Button loading={busy === 'checkout'} onClick={startCheckout}>
              Upgrade to Pro
            </Button>
          )
        }
        footnote={
          isPro && periodEnd
            ? `Renews ${new Intl.DateTimeFormat('en', { dateStyle: 'medium' }).format(new Date(periodEnd))}`
            : null
        }
      />
    </div>
  );
}

interface PlanProps {
  name: string;
  price: string;
  suffix?: string;
  active?: boolean;
  highlighted?: boolean;
  bullets: string[];
  cta: React.ReactNode | null;
  footnote?: string | null;
}

function Plan({ name, price, suffix, active, highlighted, bullets, cta, footnote }: PlanProps) {
  return (
    <div
      className={cn(
        'relative flex flex-col gap-4 rounded-2xl border bg-ink-900 p-6 transition',
        highlighted ? 'border-accent/50 shadow-glow' : 'border-ink-800',
      )}
    >
      {active && (
        <span className="absolute right-4 top-4 rounded-full border border-accent/40 bg-accent/15 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-lime-400">
          Current
        </span>
      )}
      <div className="flex items-baseline gap-1">
        <span className="text-2xl font-semibold text-ink-100">{name}</span>
      </div>
      <div className="flex items-baseline gap-1">
        <span className="text-4xl font-semibold tracking-tight text-ink-100">{price}</span>
        {suffix && <span className="text-sm text-ink-300">{suffix}</span>}
      </div>
      <ul className="flex flex-col gap-2 text-sm text-ink-200">
        {bullets.map((b) => (
          <li key={b} className="flex items-start gap-2">
            <span aria-hidden className="mt-1 h-1.5 w-1.5 rounded-full bg-lime-500" />
            {b}
          </li>
        ))}
      </ul>
      <div className="mt-auto flex flex-col gap-2">
        {cta}
        {footnote && <p className="text-xs text-ink-400">{footnote}</p>}
      </div>
    </div>
  );
}
