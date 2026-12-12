import { SupabaseClient } from '@supabase/supabase-js';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

import { SUPABASE_AUTH_ENABLED } from '@/constants/config';
import {
  resetSupabasePassword,
  signInWithSupabase,
  signOutSupabase,
  signUpWithSupabase,
  updatePassword,
  updateProfileName,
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

  test('updateProfileName updates name locally without calling Supabase while locked/guest', async () => {
    const updateUserMock = jest.fn();
    const mockClient = { auth: { updateUser: updateUserMock } } as unknown as SupabaseClient;

    useAuthStore.getState().continueAsGuest();
    const guestUser = useAuthStore.getState().user;

    const badRes = await updateProfileName('A', guestUser, mockClient);
    expect(badRes.ok).toBe(false);

    const res = await updateProfileName('Adnan', guestUser, mockClient);
    expect(res.ok).toBe(true);
    expect(res.user?.fullName).toBe('Adnan');
    expect(updateUserMock).not.toHaveBeenCalled();

    useAuthStore.getState().updateDisplayName('Adnan');
    expect(useAuthStore.getState().user?.fullName).toBe('Adnan');
  });

  test('updatePassword stays locked without calling Supabase and signOutSupabase is safe offline', async () => {
    const updateUserMock = jest.fn();
    const signOutMock = jest.fn();
    const mockClient = {
      auth: { updateUser: updateUserMock, signOut: signOutMock },
    } as unknown as SupabaseClient;

    const passRes = await updatePassword('secret123', 'secret123', null, mockClient);
    expect(passRes.ok).toBe(false);
    expect(passRes.locked).toBe(true);
    expect(updateUserMock).not.toHaveBeenCalled();

    await signOutSupabase(mockClient);
    expect(signOutMock).not.toHaveBeenCalled();
  });
});
