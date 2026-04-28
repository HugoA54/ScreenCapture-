'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useScreenshots } from '@/hooks/useScreenshots';
import { useFoldersAndTags } from '@/hooks/useFoldersAndTags';
import { ScreenshotCard } from './ScreenshotCard';
import { ScreenshotModal } from './ScreenshotModal';
import { FilterBar, type Filters } from './FilterBar';
import { EmptyState } from './EmptyState';
import { NewFolderDialog } from './NewFolderDialog';
import { Skeleton } from '@/components/ui/Skeleton';
import type { ScreenshotWithRelations } from '@screencapture/shared';

export function Gallery() {
  const [filters, setFilters] = useState<Filters>({ search: '', folderId: null, tagIds: [] });
  const debouncedFilters = useDebounce(filters, 250);
  const { folders, tags, refresh: refreshFoldersTags } = useFoldersAndTags();
  const [folderDialogOpen, setFolderDialogOpen] = useState(false);
  const {
    items,
    loading,
    loadingMore,
    hasMore,
    error,
    loadMore,
    update,
    remove,
  } = useScreenshots({
    search: debouncedFilters.search,
    folderId: debouncedFilters.folderId,
    tagIds: debouncedFilters.tagIds,
  });
  const [active, setActive] = useState<ScreenshotWithRelations | null>(null);
  const sentinel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!sentinel.current) return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) loadMore();
      },
      { rootMargin: '600px 0px' },
    );
    obs.observe(sentinel.current);
    return () => obs.disconnect();
  }, [loadMore]);

  const filterActive =
    Boolean(filters.search.trim()) || Boolean(filters.folderId) || filters.tagIds.length > 0;

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6 px-5 py-6 sm:px-8">
      <FilterBar
        folders={folders}
        tags={tags}
        value={filters}
        onChange={setFilters}
        onCreateFolder={() => setFolderDialogOpen(true)}
      />

      <NewFolderDialog
        open={folderDialogOpen}
        onClose={() => setFolderDialogOpen(false)}
        onCreated={() => {
          void refreshFoldersTags();
        }}
      />

      {error && (
        <div role="alert" className="rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {error}
        </div>
      )}

      {loading ? (
        <SkeletonGrid />
      ) : items.length === 0 ? (
        <EmptyState filtered={filterActive} />
      ) : (
        <div
          className="
            columns-1 gap-4
            sm:columns-2
            md:columns-3
            xl:columns-4
            [&>*]:mb-4 [&>*]:break-inside-avoid
          "
        >
          {items.map((item) => (
            <ScreenshotCard key={item.id} screenshot={item} onOpen={() => setActive(item)} />
          ))}
        </div>
      )}

      {hasMore && items.length > 0 && (
        <div ref={sentinel} className="grid place-items-center py-6 text-xs text-ink-400">
          {loadingMore ? 'Loading more…' : ' '}
        </div>
      )}

      {active && (
        <ScreenshotModal
          screenshot={active}
          folders={folders}
          allTags={tags}
          onClose={() => setActive(null)}
          onUpdated={(patch) => {
            update(active.id, patch);
            setActive((cur) => (cur ? { ...cur, ...patch } : cur));
          }}
          onDeleted={() => {
            remove(active.id);
            setActive(null);
          }}
          onTagsChanged={() => {
            void refreshFoldersTags();
          }}
        />
      )}
    </div>
  );
}

function SkeletonGrid() {
  const heights = useMemo(() => Array.from({ length: 12 }, (_, i) => 180 + ((i * 73) % 220)), []);
  return (
    <div className="columns-1 gap-4 sm:columns-2 md:columns-3 xl:columns-4 [&>*]:mb-4 [&>*]:break-inside-avoid">
      {heights.map((h, i) => (
        <Skeleton key={i} className="rounded-xl" style={{ height: h }} />
      ))}
    </div>
  );
}

function useDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);
  return debounced;
}
