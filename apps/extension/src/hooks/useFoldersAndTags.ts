import { useEffect, useState } from 'react';
import { mapFolder, mapTag, type Folder, type Tag } from '@screencapture/shared';
import { getSupabase } from '../lib/supabase';
import { createLogger } from '../lib/logger';

const log = createLogger('foldersTags');

interface State {
  folders: Folder[];
  tags: Tag[];
  loading: boolean;
  error: string | null;
}

export function useFoldersAndTags(userId: string | null) {
  const [state, setState] = useState<State>({
    folders: [],
    tags: [],
    loading: true,
    error: null,
  });

  useEffect(() => {
    if (!userId) {
      setState({ folders: [], tags: [], loading: false, error: null });
      return;
    }
    let cancelled = false;
    const supabase = getSupabase();

    void (async () => {
      try {
        const [foldersRes, tagsRes] = await Promise.all([
          supabase.from('folders').select('*').eq('user_id', userId).order('name'),
          supabase.from('tags').select('*').eq('user_id', userId).order('name'),
        ]);

        if (foldersRes.error) throw foldersRes.error;
        if (tagsRes.error) throw tagsRes.error;

        if (cancelled) return;
        setState({
          folders: (foldersRes.data ?? []).map(mapFolder),
          tags: (tagsRes.data ?? []).map(mapTag),
          loading: false,
          error: null,
        });
      } catch (err) {
        log.error('load', err);
        if (cancelled) return;
        setState((s) => ({ ...s, loading: false, error: (err as Error).message }));
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [userId]);

  return state;
}
