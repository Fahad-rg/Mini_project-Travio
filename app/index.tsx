import { Redirect } from 'expo-router';
import React from 'react';

import { useTripStore } from '@/store/tripStore';

export default function Index() {
  const hasConfiguredPreferences = useTripStore(
    (state) => state.hasConfiguredPreferences
  );

  // On first launch (no saved preferences) redirect to Preferences, otherwise to Discover
  if (!hasConfiguredPreferences) {
    return <Redirect href="/preferences" />;
  }

  return <Redirect href="/(tabs)/discover" />;
}
