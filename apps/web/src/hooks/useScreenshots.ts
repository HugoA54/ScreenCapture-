'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  STORAGE_BUCKETS,
  SCREENSHOT_SELECT_WITH_RELATIONS,
  mapScreenshotWithRelations,
  type ScreenshotWithRelations,
} from '@screencapture/shared';
import { getBrowserSupabase } from '@/lib/supabase/browser';

const PAGE_SIZE = 24;
const SIGNED_URL_TTL = 60 * 60; // 1 hour

interface UseScreenshotsOptions {
  search?: string;
  folderId?: string | null;
  tagIds?: string[];
}

interface State {
  items: ScreenshotWithRelations[];
  loading: boolean;
  loadingMore: boolean;
  hasMore: boolean;
  error: string | null;
}

export function useScreenshots(opts: UseScreenshotsOptions = {}) {
  const [state, setState] = useState<State>({
    items: [],
    loading: true,
    loadingMore: false,
    hasMore: true,
    error: null,
  });
  const cursorRef = useRef<string | null>(null);
  const requestIdRef = useRef(0);

  const buildQuery = useCallback(
    (cursor: string | null) => {
      const supabase = getBrowserSupabase();
      let query = supabase
        .from('screenshots')
        .select(SCREENSHOT_SELECT_WITH_RELATIONS)
        .order('created_at', { ascending: false })
        .limit(PAGE_SIZE);

      if (opts.search?.trim()) {
        query = query.ilike('title', `%${opts.search.trim()}%`);
      }
      if (opts.folderId) {
        query = query.eq('folder_id', opts.folderId);
      }
      if (cursor) {
        query = query.lt('created_at', cursor);
      }
      return query;
    },
    [opts.search, opts.folderId],
  );

  const signItems = useCallback(
    async (rows: ScreenshotWithRelations[]): Promise<ScreenshotWithRelations[]> => {
      const supabase = getBrowserSupabase();
      const thumbPaths = rows.map((r) => r.thumbnailPath).filter((p): p is string => Boolean(p));
      const fullPaths = rows.map((r) => r.storagePath);

      const [thumbsRes, fullsRes] = await Promise.all([
        thumbPaths.length
          ? supabase.storage.from(STORAGE_BUCKETS.thumbnails).createSignedUrls(thumbPaths, SIGNED_URL_TTL)
          : Promise.resolve({ data: [], error: null } as const),
        supabase.storage.from(STORAGE_BUCKETS.screenshots).createSignedUrls(fullPaths, SIGNED_URL_TTL),
      ]);

      const thumbMap = new Map(
        (thumbsRes.data ?? []).map((s) => [s.path ?? '', s.signedUrl]),
      );
      const fullMap = new Map((fullsRes.data ?? []).map((s) => [s.path ?? '', s.signedUrl]));

      return rows.map((r) => ({
        ...r,
        thumbnailUrl: r.thumbnailPath ? (thumbMap.get(r.thumbnailPath) ?? null) : null,
        imageUrl: fullMap.get(r.storagePath) ?? null,
      }));
    },
    [],
  );

  const fetchPage = useCallback(
    async (cursor: string | null, append: boolean) => {
      const reqId = ++requestIdRef.current;
      setState((s) => ({
        ...s,
        loading: append ? s.loading : true,
        loadingMore: append,
        error: null,
      }));
      try {
        const { data, error } = await buildQuery(cursor);
        if (error) throw error;
        const mapped = (data ?? []).map((row) =>
          mapScreenshotWithRelations(row as Parameters<typeof mapScreenshotWithRelations>[0]),
        );
        const filteredByTags =
          opts.tagIds?.length
            ? mapped.filter((m) => opts.tagIds!.every((tid) => m.tags.some((t) => t.id === tid)))
            : mapped;
        const signed = await signItems(filteredByTags);
        if (reqId !== requestIdRef.current) return;

        cursorRef.current = signed.length ? signed[signed.length - 1]!.createdAt : cursorRef.current;
        setState((s) => ({
          items: append ? [...s.items, ...signed] : signed,
          loading: false,
          loadingMore: false,
          hasMore: mapped.length === PAGE_SIZE,
          error: null,
        }));
      } catch (err) {
        if (reqId !== requestIdRef.current) return;
        setState((s) => ({
          ...s,
          loading: false,
          loadingMore: false,
          error: (err as Error).message,
        }));
      }
    },
    [buildQuery, signItems, opts.tagIds],
  );

  // Initial / filter-change load
  useEffect(() => {
    cursorRef.current = null;
    void fetchPage(null, false);
  }, [fetchPage]);

  const loadMore = useCallback(() => {
    if (state.loadingMore || !state.hasMore) return;
    void fetchPage(cursorRef.current, true);
  }, [fetchPage, state.loadingMore, state.hasMore]);

  const remove = useCallback((id: string) => {
    setState((s) => ({ ...s, items: s.items.filter((i) => i.id !== id) }));
  }, []);

  const update = useCallback((id: string, patch: Partial<ScreenshotWithRelations>) => {
    setState((s) => ({
      ...s,
      items: s.items.map((i) => (i.id === id ? { ...i, ...patch } : i)),
    }));
  }, []);

  return { ...state, loadMore, remove, update };
}
