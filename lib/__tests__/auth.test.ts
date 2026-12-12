import { SupabaseClient } from '@supabase/supabase-js';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

import { SUPABASE_AUTH_ENABLED } from '@/constants/config';
import {
  resetSupabasePassword,
  signInWithSupabase,
  signUpWithSupabase,
} from '@/lib/auth';
import { useAuthStore } from '@/store/authStore';

describe('Locked Supabase authentication (lib/auth.ts & store/authStore.ts)', () => {
  beforeEach(() => {
    useAuthStore.getState().signOut();
  });

  test('SUPABASE_AUTH_ENABLED is locked to false by default', () => {
    expect(SUPABASE_AUTH_ENABLED).toBe(false);
  });

  test('signInWithSupabase, signUpWithSupabase, and resetSupabasePassword stay locked without calling Supabase', async () => {
    const signInMock = jest.fn();
    const signUpMock = jest.fn();
    const resetMock = jest.fn();

    const mockClient = {
      auth: {
        signInWithPassword: signInMock,
        signUp: signUpMock,
        resetPasswordForEmail: resetMock,
      },
    } as unknown as SupabaseClient;

    const signInRes = await signInWithSupabase('user@example.com', 'secret123', mockClient);
    expect(signInRes.ok).toBe(false);
    expect(signInRes.locked).toBe(true);
    expect(signInMock).not.toHaveBeenCalled();

    const signUpRes = await signUpWithSupabase('Rohan', 'user@example.com', 'secret123', mockClient);
    expect(signUpRes.ok).toBe(false);
    expect(signUpRes.locked).toBe(true);
    expect(signUpMock).not.toHaveBeenCalled();

    const resetRes = await resetSupabasePassword('user@example.com', mockClient);
    expect(resetRes.ok).toBe(false);
    expect(resetRes.locked).toBe(true);
    expect(resetMock).not.toHaveBeenCalled();
  });

  test('continueAsGuest sets guest user locally and signOut clears it', () => {
    useAuthStore.getState().continueAsGuest();
    const afterGuest = useAuthStore.getState();
    expect(afterGuest.isGuest).toBe(true);
    expect(afterGuest.user?.provider).toBe('guest');

    useAuthStore.getState().signOut();
    const afterSignOut = useAuthStore.getState();
    expect(afterSignOut.isGuest).toBe(false);
    expect(afterSignOut.user).toBeNull();
  });
});
