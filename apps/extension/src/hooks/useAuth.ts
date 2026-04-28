import { useEffect, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { getSupabase } from '../lib/supabase';
import { createLogger } from '../lib/logger';

const log = createLogger('useAuth');

export type AuthStatus = 'loading' | 'authenticated' | 'anonymous';

export interface AuthState {
  status: AuthStatus;
  user: User | null;
  session: Session | null;
}

export function useAuth(): AuthState & {
  signInWithPassword: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<{ needsConfirmation: boolean }>;
  signOut: () => Promise<void>;
} {
  const [state, setState] = useState<AuthState>({
    status: 'loading',
    user: null,
    session: null,
  });

  useEffect(() => {
    const supabase = getSupabase();
    let mounted = true;

    void supabase.auth.getSession().then(({ data, error }) => {
      if (error) log.error('getSession', error);
      if (!mounted) return;
      setState({
        status: data.session ? 'authenticated' : 'anonymous',
        user: data.session?.user ?? null,
        session: data.session ?? null,
      });
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      setState({
        status: session ? 'authenticated' : 'anonymous',
        user: session?.user ?? null,
        session,
      });
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const supabase = getSupabase();

  const signInWithPassword = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      log.error('signIn', error);
      throw error;
    }
  };

  const signUp = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signUp({ email, password });
    if (error) {
      log.error('signUp', error);
      throw error;
    }
    return { needsConfirmation: !data.session };
  };

  const signOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      log.error('signOut', error);
      throw error;
    }
  };

  return { ...state, signInWithPassword, signUp, signOut };
}
