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

/**
 * Updates the signed-in user's display name.
 * Works offline/locally for Guest sessions or while Supabase auth is locked,
 * and syncs to Supabase user metadata when enabled.
 */
export async function updateProfileName(
  fullName: string,
  currentUser: AuthUser | null,
  client: SupabaseClient | null = supabaseClientInstance
): Promise<AuthResult> {
  const cleanName = fullName.trim();
  if (cleanName.length < 2) {
    return {
      ok: false,
      error: 'Please enter at least 2 characters for your name.',
    };
  }

  if (
    !currentUser ||
    currentUser.provider === 'guest' ||
    !SUPABASE_AUTH_ENABLED
  ) {
    return {
      ok: true,
      user: {
        id: currentUser?.id ?? 'guest-local',
        email: currentUser?.email ?? 'guest@travio.app',
        fullName: cleanName,
        provider: currentUser?.provider ?? 'guest',
      },
    };
  }

  if (!client) {
    return { ok: false, error: 'Supabase client is not configured.' };
  }

  const { data, error } = await client.auth.updateUser({
    data: { full_name: cleanName },
  });

  if (error) {
    return {
      ok: false,
      error: error.message ?? 'Unable to update your name right now.',
    };
  }

  return {
    ok: true,
    user: {
      id: data.user?.id ?? currentUser.id,
      email: data.user?.email ?? currentUser.email,
      fullName: cleanName,
      provider: 'supabase',
    },
  };
}

/**
 * Updates the current user's password via Supabase Auth.
 * Short-circuits cleanly without network/credit usage while SUPABASE_AUTH_ENABLED is false.
 */
export async function updatePassword(
  newPassword: string,
  confirmPassword: string,
  currentUser: AuthUser | null,
  client: SupabaseClient | null = supabaseClientInstance
): Promise<AuthResult> {
  if (!SUPABASE_AUTH_ENABLED) {
    return {
      ok: false,
      locked: true,
      error:
        'Password updates require Supabase Cloud Login to be unlocked.',
    };
  }

  if (!currentUser || currentUser.provider === 'guest') {
    return {
      ok: false,
      error:
        'Guest sessions do not use a password. Sign in with an account to set a password.',
    };
  }

  if (!newPassword || newPassword.length < 6) {
    return {
      ok: false,
      error: 'New password must be at least 6 characters.',
    };
  }

  if (newPassword !== confirmPassword) {
    return {
      ok: false,
      error: 'Passwords do not match.',
    };
  }

  if (!client) {
    return { ok: false, error: 'Supabase client is not configured.' };
  }

  const { error } = await client.auth.updateUser({ password: newPassword });
  if (error) {
    return {
      ok: false,
      error: error.message ?? 'Unable to update password right now.',
    };
  }

  return { ok: true, user: currentUser };
}

/**
 * Signs out the active Supabase session if unlocked; no-ops safely when locked or guest.
 */
export async function signOutSupabase(
  client: SupabaseClient | null = supabaseClientInstance
): Promise<void> {
  if (!SUPABASE_AUTH_ENABLED || !client) {
    return;
  }
  try {
    await client.auth.signOut();
  } catch {
    // Fail silently so local sign-out always succeeds
  }
}
