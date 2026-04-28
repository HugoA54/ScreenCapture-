import type { CSSProperties } from 'react';
import { cn } from '@/lib/utils';

export function Skeleton({ className, style }: { className?: string; style?: CSSProperties }) {
  return (
    <div
      aria-hidden="true"
      style={style}
      className={cn(
        'animate-shimmer rounded-md bg-ink-800',
        'bg-[linear-gradient(90deg,rgba(21,27,36,0.6)_0%,rgba(42,51,64,0.8)_50%,rgba(21,27,36,0.6)_100%)] bg-[length:800px_100%]',
        className,
      )}
    />
  );
}
