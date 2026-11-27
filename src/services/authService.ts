import type { AuthError } from '@supabase/supabase-js';
import type { Lang } from '../i18n';
import type { Profile } from '../types';
import { supabase } from './supabase';

/** Every function returns a translation key (namespace "auth") for errors, never raw server text. */
export type ServiceError = string | null;

function requireClient() {
  if (!supabase) throw new Error('Supabase is not configured');
  return supabase;
}

export function authErrorKey(error: AuthError): string {
  switch (error.code) {
    case 'invalid_credentials': return 'errors.invalidCredentials';
    case 'email_not_confirmed': return 'errors.emailNotConfirmed';
    case 'user_already_exists':
    case 'email_exists': return 'errors.emailExists';
    case 'weak_password': return 'errors.weakPassword';
    case 'signup_disabled': return 'errors.signupDisabled';
    case 'over_request_rate_limit':
    case 'over_email_send_rate_limit': return 'errors.rateLimit';
  }
  if (error.status === 429) return 'errors.rateLimit';
  if (/failed to fetch|network/i.test(error.message)) return 'errors.network';
  return 'errors.generic';
}

interface SignUpInput { email: string; password: string; fullName: string; language: Lang }

export async function signUp({ email, password, fullName, language }: SignUpInput): Promise<{ error: ServiceError; needsEmailConfirmation: boolean }> {
  const client = requireClient();
  const { data, error } = await client.auth.signUp({
    email,
    password,
    options: {
      // Only these two values are sent. The role is never sent: the database trigger always creates role = 'user'.
      data: { full_name: fullName, preferred_language: language },
      emailRedirectTo: `${window.location.origin}/login`,
    },
  });
  if (error) return { error: authErrorKey(error), needsEmailConfirmation: false };
  // When the email already exists Supabase returns a fake user with no identities (to avoid leaking accounts).
  if (data.user && data.user.identities?.length === 0) return { error: 'errors.emailExists', needsEmailConfirmation: false };
  return { error: null, needsEmailConfirmation: !data.session };
}

export async function signIn(email: string, password: string): Promise<{ error: ServiceError }> {
  const { error } = await requireClient().auth.signInWithPassword({ email, password });
  return { error: error ? authErrorKey(error) : null };
}

export async function signOut(): Promise<void> {
  await requireClient().auth.signOut();
}

/** Reads the signed-in user's own profile (RLS only allows own row). Returns null if the row does not exist. */
export async function fetchProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await requireClient()
    .from('profiles')
    .select('id, full_name, avatar_url, governorate, bio, preferred_language, role, created_at')
    .eq('id', userId)
    .maybeSingle();
  if (error) throw error;
  // No error but no row: either the row really is missing, or RLS filtered it out. Say so in the console.
  if (!data) console.warn(`[Community Pulse] profiles query succeeded but returned no row for user ${userId}`);
  return data as Profile | null;
}
