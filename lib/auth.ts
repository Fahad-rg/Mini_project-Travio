import { SupabaseClient } from '@supabase/supabase-js';

import { SUPABASE_AUTH_ENABLED } from '@/constants/config';
import { supabaseClientInstance } from '@/lib/data/placesRepository';

export interface AuthUser {
  id: string;
  email: string;
  fullName?: string;
  provider: 'supabase' | 'guest';
}

export interface AuthResult {
  ok: boolean;
  locked?: boolean;
  user?: AuthUser;
  error?: string;
}

const LOCKED_MESSAGE =
  'Supabase login is currently locked to save credits. Tap "Continue as Guest" to plan your trip right away.';

function validateEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

/**
 * Signs in with Supabase email/password authentication.
 * Short-circuits cleanly without network/credit usage while SUPABASE_AUTH_ENABLED is false.
 */
export async function signInWithSupabase(
  email: string,
  password: string,
  client: SupabaseClient | null = supabaseClientInstance
): Promise<AuthResult> {
  if (!SUPABASE_AUTH_ENABLED) {
    return {
      ok: false,
      locked: true,
      error: LOCKED_MESSAGE,
    };
  }

  const cleanEmail = email.trim();
  if (!validateEmail(cleanEmail)) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }
  if (!password || password.length < 6) {
    return { ok: false, error: 'Password must be at least 6 characters.' };
  }
  if (!client) {
    return { ok: false, error: 'Supabase client is not configured.' };
  }

  const { data, error } = await client.auth.signInWithPassword({
    email: cleanEmail,
    password,
  });

  if (error || !data.user) {
    return {
      ok: false,
      error: error?.message ?? 'Unable to sign in right now.',
    };
  }

  return {
    ok: true,
    user: {
      id: data.user.id,
      email: data.user.email ?? cleanEmail,
      fullName:
        typeof data.user.user_metadata?.full_name === 'string'
          ? data.user.user_metadata.full_name
          : undefined,
      provider: 'supabase',
    },
  };
}

/**
 * Registers a new user with Supabase email/password authentication.
 * Short-circuits cleanly without network/credit usage while SUPABASE_AUTH_ENABLED is false.
 */
export async function signUpWithSupabase(
  fullName: string,
  email: string,
  password: string,
  client: SupabaseClient | null = supabaseClientInstance
): Promise<AuthResult> {
  if (!SUPABASE_AUTH_ENABLED) {
    return {
      ok: false,
      locked: true,
      error: LOCKED_MESSAGE,
    };
  }

  const cleanName = fullName.trim();
  const cleanEmail = email.trim();
  if (cleanName.length < 2) {
    return { ok: false, error: 'Please enter your full name.' };
  }
  if (!validateEmail(cleanEmail)) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }
  if (!password || password.length < 6) {
    return { ok: false, error: 'Password must be at least 6 characters.' };
  }
  if (!client) {
    return { ok: false, error: 'Supabase client is not configured.' };
  }

  const { data, error } = await client.auth.signUp({
    email: cleanEmail,
    password,
    options: {
      data: { full_name: cleanName },
    },
  });

  if (error || !data.user) {
    return {
      ok: false,
      error: error?.message ?? 'Unable to create account right now.',
    };
  }

  return {
    ok: true,
    user: {
      id: data.user.id,
      email: data.user.email ?? cleanEmail,
      fullName: cleanName,
      provider: 'supabase',
    },
  };
}

/**
 * Sends a password reset link via Supabase Auth.
 * Short-circuits cleanly without network/credit usage while SUPABASE_AUTH_ENABLED is false.
 */
export async function resetSupabasePassword(
  email: string,
  client: SupabaseClient | null = supabaseClientInstance
): Promise<AuthResult> {
  if (!SUPABASE_AUTH_ENABLED) {
    return {
      ok: false,
      locked: true,
      error: LOCKED_MESSAGE,
    };
  }

  const cleanEmail = email.trim();
  if (!validateEmail(cleanEmail)) {
    return { ok: false, error: 'Please enter a valid email address first.' };
  }
  if (!client) {
    return { ok: false, error: 'Supabase client is not configured.' };
  }

  const { error } = await client.auth.resetPasswordForEmail(cleanEmail);
  if (error) {
    return { ok: false, error: error.message };
  }

  return { ok: true };
}
