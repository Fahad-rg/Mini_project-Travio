import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/plus-jakarta-sans';
import { Ionicons } from '@expo/vector-icons';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { StyleSheet, Text, View, useColorScheme } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ErrorBoundary } from '@/components/ErrorBoundary';
import { FontFamily, Radius, useThemeColors } from '@/constants/theme';

// Prevent native splash screen from auto-hiding before fonts are ready
SplashScreen.preventAutoHideAsync().catch(() => {
  /* ignore on web/hot-reload */
});

export default function RootLayout() {
  const scheme = useColorScheme();
  const colors = useThemeColors();
  const isDark = scheme === 'dark';

  const [fontsLoaded, fontError] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync().catch(() => {
        /* ignore */
      });
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) {
    return (
      <View style={styles.splashScreen}>
        <View style={styles.splashIconCircle}>
          <Ionicons name="compass" size={52} color="#0F766E" />
        </View>
        <Text style={styles.splashTitle}>Travio</Text>
        <Text style={styles.splashTagline}>Your places. Your budget. Your plan.</Text>
      </View>
    );
  }

  return (
    <ErrorBoundary>
      <GestureHandlerRootView style={[styles.container, { backgroundColor: colors.background }]}>
        <SafeAreaProvider>
          <StatusBar style={isDark ? 'light' : 'dark'} />
          <Stack
            screenOptions={{
              headerStyle: {
                backgroundColor: colors.surface,
              },
              headerTintColor: colors.primary,
              headerTitleStyle: {
                fontWeight: '700',
                color: colors.textPrimary,
                fontFamily: FontFamily.bold,
              },
              contentStyle: {
                backgroundColor: colors.background,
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
                title: 'Travio Preferences',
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
                headerShown: false,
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
  },
  splashScreen: {
    flex: 1,
    backgroundColor: '#0F766E',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  splashIconCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 6,
  },
  splashTitle: {
    fontSize: 40,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.5,
  },
  splashTagline: {
    fontSize: 16,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.9)',
    marginTop: 8,
    textAlign: 'center',
  },
});
