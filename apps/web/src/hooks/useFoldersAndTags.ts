'use client';

import { useCallback, useEffect, useState } from 'react';
import { mapFolder, mapTag, type Folder, type Tag } from '@screencapture/shared';
import { getBrowserSupabase } from '@/lib/supabase/browser';

interface State {
  folders: Folder[];
  tags: Tag[];
  loading: boolean;
}

export function useFoldersAndTags() {
  const [state, setState] = useState<State>({ folders: [], tags: [], loading: true });

  const refresh = useCallback(async () => {
    const supabase = getBrowserSupabase();
    const [foldersRes, tagsRes] = await Promise.all([
      supabase.from('folders').select('*').order('name'),
      supabase.from('tags').select('*').order('name'),
    ]);
    setState({
      folders: (foldersRes.data ?? []).map(mapFolder),
      tags: (tagsRes.data ?? []).map(mapTag),
      loading: false,
    });
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return { ...state, refresh };
}
