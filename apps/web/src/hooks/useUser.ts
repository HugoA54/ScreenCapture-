'use client';

import { useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { mapProfile, type Profile } from '@screencapture/shared';
import { getBrowserSupabase } from '@/lib/supabase/browser';

interface State {
  user: User | null;
  profile: Profile | null;
  loading: boolean;
}

export function useUser(): State & { refresh: () => Promise<void> } {
  const [state, setState] = useState<State>({ user: null, profile: null, loading: true });

  const load = async () => {
    const supabase = getBrowserSupabase();
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) {
      setState({ user: null, profile: null, loading: false });
      return;
    }
    const { data: profile } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userData.user.id)
      .single();
    setState({
      user: userData.user,
      profile: profile ? mapProfile(profile) : null,
      loading: false,
    });
  };

  useEffect(() => {
    void load();
    const supabase = getBrowserSupabase();
    const { data: sub } = supabase.auth.onAuthStateChange(() => {
      void load();
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  return { ...state, refresh: load };
}
