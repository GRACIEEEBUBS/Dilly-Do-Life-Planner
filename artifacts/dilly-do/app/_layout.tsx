import React, { useEffect } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from '@expo-google-fonts/inter';
import {
  PlayfairDisplay_400Regular,
  PlayfairDisplay_500Medium,
  PlayfairDisplay_600SemiBold,
  PlayfairDisplay_700Bold,
} from '@expo-google-fonts/playfair-display';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { DillyDoProvider } from '@/context/DillyDoContext';
import { ActivityOnboarding } from '@/components/ActivityOnboarding';
import { setBaseUrl } from '@workspace/api-client-react';
import { SubscriptionProvider, useSubscription } from '@/lib/revenuecat';
import { useDillyDo } from '@/context/DillyDoContext';

// Prevent the splash screen from auto-hiding before asset loading is complete.
SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient();
setBaseUrl(process.env.EXPO_PUBLIC_DOMAIN ? `https://${process.env.EXPO_PUBLIC_DOMAIN}` : null);

function RootLayoutNav() {
  return (
    <Stack screenOptions={{ headerBackTitle: 'Back', headerTitleStyle: { fontFamily: 'PlayfairDisplay_700Bold' } }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="focus" options={{ headerShown: false, presentation: 'card' }} />
      <Stack.Screen name="important-projects" options={{ headerShown: false, presentation: 'card' }} />
      <Stack.Screen name="long-term-projects" options={{ headerShown: false, presentation: 'card' }} />
      <Stack.Screen name="themes" options={{ headerShown: false, presentation: 'card' }} />
      <Stack.Screen name="pro-pack" options={{ headerShown: false, presentation: 'card' }} />
    </Stack>
  );
}

function EntitlementThemeGuard() {
  const { isPro, isLoading } = useSubscription();
  const { theme, setTheme } = useDillyDo();
  useEffect(() => {
    if (!isLoading && !isPro && theme.startsWith('pro-')) setTheme('spring');
  }, [isLoading, isPro, theme, setTheme]);
  return null;
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    PlayfairDisplay_400Regular,
    PlayfairDisplay_500Medium,
    PlayfairDisplay_600SemiBold,
    PlayfairDisplay_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) return null;

  return (
    <SafeAreaProvider>
      <ErrorBoundary>
        <QueryClientProvider client={queryClient}>
          <SubscriptionProvider>
            <DillyDoProvider>
              <EntitlementThemeGuard />
              <GestureHandlerRootView style={{ flex: 1 }}>
                <KeyboardProvider>
                  <RootLayoutNav />
                  <ActivityOnboarding />
                </KeyboardProvider>
              </GestureHandlerRootView>
            </DillyDoProvider>
          </SubscriptionProvider>
        </QueryClientProvider>
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}
