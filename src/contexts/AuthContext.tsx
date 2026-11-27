import { createContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { fetchProfile, signOut as signOutService } from '../services/authService';
import { isSupabaseConfigured, supabase } from '../services/supabase';
import type { Profile } from '../types';

export interface AuthContextValue {
  configured: boolean;
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  /** true until the stored session has been checked (prevents redirect flicker on refresh) */
  loading: boolean;
  profileLoading: boolean;
  /** Technical details (e.g. "42501: permission denied for table profiles") when loading the profile failed, otherwise null */
  profileError: string | null;
  signOut: () => Promise<void>;
}

/** Supabase errors are plain objects with code/message/hint, so build a readable one-line summary. */
function describeError(err: unknown): string {
  if (err && typeof err === 'object' && 'message' in err) {
    const { code, message } = err as { code?: string; message?: string };
    return code ? `${code}: ${message}` : String(message);
  }
  return String(err);
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  // `loadedFor` records which user the stored profile belongs to, so "loading" is derived (no flash of "not found").
  const [loaded, setLoaded] = useState<{ id: string; profile: Profile | null; error: string | null } | null>(null);
  const userId = session?.user.id;
  const profile = loaded && loaded.id === userId ? loaded.profile : null;
  const profileError = loaded && loaded.id === userId ? loaded.error : null;
  const profileLoading = Boolean(userId) && loaded?.id !== userId;

  // Session persistence: supabase-js stores the session in localStorage and restores it here.
  useEffect(() => {
    if (!supabase) return;
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setSession(data.session);
      setLoading(false);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  // Load the profile whenever the signed-in user changes.
  useEffect(() => {
    if (!userId) return;
    let active = true;
    fetchProfile(userId)
      .then((p) => active && setLoaded({ id: userId, profile: p, error: null }))
      .catch((err: unknown) => {
        // Keep the real error: log it for debugging and expose it, instead of pretending the profile does not exist.
        console.error('[Community Pulse] Failed to load profile:', err);
        if (active) setLoaded({ id: userId, profile: null, error: describeError(err) });
      });
    return () => {
      active = false;
    };
  }, [userId]);

  const value = useMemo<AuthContextValue>(
    () => ({
      configured: isSupabaseConfigured,
      user: session?.user ?? null,
      session,
      profile,
      loading,
      profileLoading,
      profileError,
      signOut: async () => {
        await signOutService();
        setLoaded(null);
      },
    }),
    [session, profile, loading, profileLoading, profileError],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
