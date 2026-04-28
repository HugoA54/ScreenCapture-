'use client';

import Image from 'next/image';
import { useState } from 'react';
import { formatRelativeTime, type ScreenshotWithRelations } from '@screencapture/shared';
import { cn } from '@/lib/utils';

interface ScreenshotCardProps {
  screenshot: ScreenshotWithRelations;
  onOpen: () => void;
}

export function ScreenshotCard({ screenshot, onOpen }: ScreenshotCardProps) {
  const [loaded, setLoaded] = useState(false);
  const aspect =
    screenshot.width && screenshot.height ? screenshot.width / screenshot.height : 16 / 9;

  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`Open ${screenshot.title}`}
      className="group relative block w-full overflow-hidden rounded-xl border border-ink-800/80 bg-ink-900 text-left shadow-card transition hover:border-accent/50 hover:shadow-glow focus-visible:border-accent"
    >
      <div className="relative w-full" style={{ aspectRatio: `${aspect}` }}>
        {!loaded && (
          <div className="absolute inset-0 animate-shimmer bg-[linear-gradient(90deg,rgba(21,27,36,0.6)_0%,rgba(42,51,64,0.8)_50%,rgba(21,27,36,0.6)_100%)] bg-[length:800px_100%]" />
        )}
        {screenshot.thumbnailUrl ? (
          <Image
            src={screenshot.thumbnailUrl}
            alt={screenshot.title}
            fill
            sizes="(min-width: 1280px) 25vw, (min-width: 768px) 33vw, 50vw"
            loading="lazy"
            decoding="async"
            onLoad={() => setLoaded(true)}
            className={cn(
              'object-cover transition-all duration-300',
              loaded ? 'opacity-100' : 'opacity-0',
              'group-hover:scale-[1.02]',
            )}
          />
        ) : (
          <div className="absolute inset-0 grid place-items-center text-ink-400">
            <span className="text-xs">No preview</span>
          </div>
        )}
      </div>

      <div className="absolute inset-x-0 bottom-0 translate-y-2 bg-gradient-to-t from-ink-950/95 via-ink-950/70 to-transparent p-3 opacity-0 transition group-hover:translate-y-0 group-hover:opacity-100">
        <div className="line-clamp-2 text-sm font-medium text-ink-100">{screenshot.title}</div>
        <div className="mt-0.5 flex items-center gap-2 text-[11px] text-ink-300">
          <span>{formatRelativeTime(screenshot.createdAt)}</span>
          {screenshot.folder && (
            <>
              <span aria-hidden>·</span>
              <span className="truncate">{screenshot.folder.name}</span>
            </>
          )}
          {screenshot.tags.length > 0 && (
            <>
              <span aria-hidden>·</span>
              <span className="truncate">{screenshot.tags.map((t) => `#${t.name}`).join(' ')}</span>
            </>
          )}
        </div>
      </div>
    </button>
  );
}
