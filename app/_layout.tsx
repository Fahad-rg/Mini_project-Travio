import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ErrorBoundary } from '@/components/ErrorBoundary';
import { Colors } from '@/constants/theme';

export default function RootLayout() {
  return (
    <ErrorBoundary>
      <GestureHandlerRootView style={styles.container}>
        <SafeAreaProvider>
          <StatusBar style="dark" />
        <Stack
          screenOptions={{
            headerStyle: {
              backgroundColor: Colors.light.surface,
            },
            headerTintColor: Colors.light.primary,
            headerTitleStyle: {
              fontWeight: '700',
              color: Colors.light.text,
            },
            contentStyle: {
              backgroundColor: Colors.light.background,
            },
          }}
        >
          <Stack.Screen
            name="index"
            options={{
              headerShown: false,
            }}
          />
          <Stack.Screen
            name="(tabs)"
            options={{
              headerShown: false,
            }}
          />
          <Stack.Screen
            name="preferences"
            options={{
              title: 'Trip Preferences',
              headerBackTitle: 'Back',
            }}
          />
          <Stack.Screen
            name="saved"
            options={{
              title: 'Saved Trips',
              headerBackTitle: 'Back',
            }}
          />
          <Stack.Screen
            name="analytics"
            options={{
              title: 'Trip Analytics',
              headerBackTitle: 'Back',
            }}
          />
          <Stack.Screen
            name="place-detail"
            options={{
              title: 'Place Details',
              presentation: 'modal',
              headerShown: false, // We render a custom modal header
            }}
          />
        </Stack>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
});
