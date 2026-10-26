import React, { useEffect, useLayoutEffect, useRef } from 'react';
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
import { getDeveloperAccess, setAuthTokenGetter, setBaseUrl } from '@workspace/api-client-react';
import { isRevenueCatBillingSupported, SubscriptionProvider, useSubscription } from '@/lib/revenuecat';
import { ClerkLoaded, ClerkProvider, useAuth } from '@clerk/expo';
import { tokenCache } from '@clerk/expo/token-cache';
import { Platform, View } from 'react-native';
import { HomeExit } from '@/components/HomeExit';

// Prevent the splash screen from auto-hiding before asset loading is complete.
SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient();
setBaseUrl(process.env.EXPO_PUBLIC_DOMAIN ? `https://${process.env.EXPO_PUBLIC_DOMAIN}` : null);
const clerkPublishableKey = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY;
const clerkProxyUrl = process.env.EXPO_PUBLIC_CLERK_PROXY_URL || undefined;

function NativeAuthTokenBridge() {
  const { getToken, userId, isLoaded, isSignedIn } = useAuth();
  const { identify, identityVerified, setDeveloperAccess } = useSubscription();
  const getTokenRef = useRef(getToken);
  getTokenRef.current = getToken;

  useEffect(() => {
    if (Platform.OS === 'web') {
      setAuthTokenGetter(null);
      return;
    }
    setAuthTokenGetter(() => getToken());
    return () => setAuthTokenGetter(null);
  }, [getToken]);

  useLayoutEffect(() => {
    // Fail closed on every account change. The server checks the verified
    // address on the authenticated Clerk user; the device never supplies it.
    setDeveloperAccess(null, false);
    if (!isLoaded || !isSignedIn || !userId) return;
    let cancelled = false;
    void (async () => {
      try {
        const token = await getTokenRef.current();
        if (!token || cancelled) return;
        const result = await getDeveloperAccess({ cache: 'no-store', headers: { Authorization: `Bearer ${token}` } });
        if (!cancelled) setDeveloperAccess(userId, result.granted);
      } catch {
        if (!cancelled) setDeveloperAccess(null, false);
      }
    })();
    return () => { cancelled = true; };
  }, [isLoaded, isSignedIn, userId, setDeveloperAccess]);

  useLayoutEffect(() => {
    if (!isLoaded || Platform.OS === 'web' || !isRevenueCatBillingSupported) return;
    let cancelled = false;
    let retryTimer: ReturnType<typeof setTimeout> | undefined;
    let retryDelay = 2_000;
    const target = isSignedIn ? userId ?? null : null;
    const verifyIdentity = async () => {
      const verified = await identify(target);
      if (cancelled || verified) return;
      retryTimer = setTimeout(() => {
        retryDelay = Math.min(retryDelay * 2, 30_000);
        void verifyIdentity();
      }, retryDelay);
    };
    void verifyIdentity();
    return () => {
      cancelled = true;
      if (retryTimer) clearTimeout(retryTimer);
    };
  }, [identify, identityVerified, isLoaded, isSignedIn, userId]);

  return null;
}

function OptionalClerkProvider({ children }: { children: React.ReactNode }) {
  if (!clerkPublishableKey) {
    return (
      <>
        {Platform.OS !== 'web' && isRevenueCatBillingSupported ? <GuestBillingIdentityBridge /> : null}
        {children}
      </>
    );
  }

  return (
    <ClerkProvider
      publishableKey={clerkPublishableKey}
      tokenCache={Platform.OS === 'web' ? undefined : tokenCache}
      proxyUrl={clerkProxyUrl}
    >
      <ClerkLoaded>
        <NativeAuthTokenBridge />
        {children}
      </ClerkLoaded>
    </ClerkProvider>
  );
}

function GuestBillingIdentityBridge() {
  const { identify, identityVerified } = useSubscription();

  useLayoutEffect(() => {
    if (!isRevenueCatBillingSupported) return;
    let cancelled = false;
    let retryTimer: ReturnType<typeof setTimeout> | undefined;
    let retryDelay = 2_000;
    const verifyGuestIdentity = async () => {
      const verified = await identify(null);
      if (cancelled || verified) return;
      retryTimer = setTimeout(() => {
        retryDelay = Math.min(retryDelay * 2, 30_000);
        void verifyGuestIdentity();
      }, retryDelay);
    };
    void verifyGuestIdentity();
    return () => {
      cancelled = true;
      if (retryTimer) clearTimeout(retryTimer);
    };
  }, [identify, identityVerified]);

  return null;
}

function RootLayoutNav() {
  return (
    <View style={{ flex: 1 }}>
      <HomeExit />
      <View style={{ flex: 1 }}>
    <Stack screenOptions={{ headerBackTitle: 'Back', headerTitleStyle: { fontFamily: 'PlayfairDisplay_700Bold' } }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="(hub)" options={{ headerShown: false }} />
      <Stack.Screen name="focus" options={{ headerShown: false, presentation: 'card' }} />
      <Stack.Screen name="important-projects" options={{ headerShown: false, presentation: 'card' }} />
      <Stack.Screen name="long-term-projects" options={{ headerShown: false, presentation: 'card' }} />
      <Stack.Screen name="themes" options={{ headerShown: false, presentation: 'card' }} />
      <Stack.Screen name="pro-pack" options={{ headerShown: false, presentation: 'card' }} />
      <Stack.Screen name="sign-in" options={{ headerShown: false }} />
      <Stack.Screen name="sign-up" options={{ headerShown: false }} />
    </Stack>
      </View>
    </View>
  );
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
              <GestureHandlerRootView style={{ flex: 1 }}>
                <KeyboardProvider>
                  <OptionalClerkProvider>
                    <RootLayoutNav />
                  </OptionalClerkProvider>
                </KeyboardProvider>
              </GestureHandlerRootView>
            </DillyDoProvider>
          </SubscriptionProvider>
        </QueryClientProvider>
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}
