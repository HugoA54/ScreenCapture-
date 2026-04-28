'use client';

import { useEffect, useState } from 'react';
import { mapFolder, mapTag, type Folder, type Tag } from '@screencapture/shared';
import { getBrowserSupabase } from '@/lib/supabase/browser';

interface State {
  folders: Folder[];
  tags: Tag[];
  loading: boolean;
}

export function useFoldersAndTags() {
  const [state, setState] = useState<State>({ folders: [], tags: [], loading: true });

  useEffect(() => {
    let cancelled = false;
    const supabase = getBrowserSupabase();

    void (async () => {
      const [foldersRes, tagsRes] = await Promise.all([
        supabase.from('folders').select('*').order('name'),
        supabase.from('tags').select('*').order('name'),
      ]);
      if (cancelled) return;
      setState({
        folders: (foldersRes.data ?? []).map(mapFolder),
        tags: (tagsRes.data ?? []).map(mapTag),
        loading: false,
      });
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  return state;
}
