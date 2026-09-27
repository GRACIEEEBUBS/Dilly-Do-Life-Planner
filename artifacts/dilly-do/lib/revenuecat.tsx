import Constants from 'expo-constants';
import React, { createContext, ReactNode, useContext, useEffect, useMemo, useState } from 'react';
import { AppState, Platform } from 'react-native';
import Purchases, { CustomerInfo, PurchasesOfferings, PurchasesPackage } from 'react-native-purchases';

export const REVENUECAT_ENTITLEMENT_IDENTIFIER = 'dilly_do_pro';

type BillingResult = {
  status: 'purchased' | 'restored' | 'cancelled' | 'failed' | 'not-found';
  message: string;
};

type SubscriptionContextValue = {
  isPro: boolean;
  isLoading: boolean;
  isPurchasing: boolean;
  isRestoring: boolean;
  billingAvailable: boolean;
  monthlyPackage?: PurchasesPackage;
  yearlyPackage?: PurchasesPackage;
  statusMessage?: string;
  purchase: (selectedPackage: PurchasesPackage) => Promise<BillingResult>;
  restore: () => Promise<BillingResult>;
  manage: () => Promise<void>;
  verifyPro: () => Promise<boolean>;
};

const Context = createContext<SubscriptionContextValue | null>(null);
let configured = false;

function apiKeyForPlatform() {
  if (Constants.executionEnvironment === 'storeClient') {
    return process.env.EXPO_PUBLIC_REVENUECAT_TEST_API_KEY;
  }
  const ios = process.env.EXPO_PUBLIC_REVENUECAT_IOS_API_KEY;
  const android = process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_API_KEY;
  if (Platform.OS === 'android') return android;
  if (Platform.OS === 'ios') return ios;
  return process.env.EXPO_PUBLIC_REVENUECAT_WEB_API_KEY;
}

async function ensureRevenueCatConfigured() {
  if (configured || await Purchases.isConfigured()) {
    configured = true;
    return;
  }
  const apiKey = apiKeyForPlatform();
  if (!apiKey) {
    if (Constants.executionEnvironment === 'storeClient') {
      throw new Error('Expo Go needs a RevenueCat Test Store key. Purchases stay unavailable until a Test Store is connected or a native development build is used.');
    }
    throw new Error('The store billing connection is not configured for this build.');
  }
  Purchases.setLogLevel(__DEV__ ? Purchases.LOG_LEVEL.DEBUG : Purchases.LOG_LEVEL.WARN);
  Purchases.configure({ apiKey });
  configured = true;
}

const hasPro = (info?: CustomerInfo) => Boolean(info?.entitlements.active[REVENUECAT_ENTITLEMENT_IDENTIFIER]);

export function SubscriptionProvider({ children }: { children: ReactNode }) {
  const [customerInfo, setCustomerInfo] = useState<CustomerInfo>();
  const [offerings, setOfferings] = useState<PurchasesOfferings>();
  const [isLoading, setIsLoading] = useState(true);
  const [isPurchasing, setIsPurchasing] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);
  const [billingAvailable, setBillingAvailable] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string>();

  const load = async () => {
    try {
      await ensureRevenueCatConfigured();
      const [info, nextOfferings] = await Promise.all([Purchases.getCustomerInfo(), Purchases.getOfferings()]);
      setCustomerInfo(info);
      setOfferings(nextOfferings);
      setBillingAvailable(true);
      setStatusMessage(undefined);
    } catch (error) {
      setCustomerInfo(undefined);
      setBillingAvailable(false);
      throw error;
    }
  };

  useEffect(() => {
    let mounted = true;
    const listener = (info: CustomerInfo) => mounted && setCustomerInfo(info);
    ensureRevenueCatConfigured()
      .then(async () => {
        Purchases.addCustomerInfoUpdateListener(listener);
        await load();
      })
      .catch(error => {
        if (!mounted) return;
        setCustomerInfo(undefined);
        setBillingAvailable(false);
        setStatusMessage(error instanceof Error ? error.message : 'Store billing is not available yet.');
      })
      .finally(() => mounted && setIsLoading(false));
    return () => {
      mounted = false;
      if (configured) Purchases.removeCustomerInfoUpdateListener(listener);
    };
  }, []);

  useEffect(() => {
    if (!configured) return;
    const recheck = () => {
      setCustomerInfo(undefined);
      setIsLoading(true);
      Purchases.invalidateCustomerInfoCache()
        .then(load)
        .catch(error => setStatusMessage(error instanceof Error ? error.message : 'Could not verify Pro. Access is paused.'))
        .finally(() => setIsLoading(false));
    };
    const subscription = AppState.addEventListener('change', state => { if (state === 'active') recheck(); });
    const interval = setInterval(() => { if (AppState.currentState === 'active') recheck(); }, 5 * 60 * 1000);
    return () => { subscription.remove(); clearInterval(interval); };
  }, [billingAvailable]);

  const monthlyPackage = offerings?.current?.availablePackages.find(item => item.identifier === '$rc_monthly');
  const yearlyPackage = offerings?.current?.availablePackages.find(item => item.identifier === '$rc_annual');

  const purchase = async (selectedPackage: PurchasesPackage): Promise<BillingResult> => {
    if (!offerings?.current?.availablePackages.some(item => item.identifier === selectedPackage.identifier)) {
      return { status: 'not-found', message: 'The selected subscription is not currently available from the store.' };
    }
    setIsPurchasing(true);
    setStatusMessage(undefined);
    try {
      const result = await Purchases.purchasePackage(selectedPackage);
      setCustomerInfo(result.customerInfo);
      if (!hasPro(result.customerInfo)) return { status: 'failed', message: 'Payment finished without an active Pro entitlement. Nothing was unlocked.' };
      return { status: 'purchased', message: 'Payment confirmed. Dilly Do Pro is now active.' };
    } catch (error) {
      const purchaseError = error as { userCancelled?: boolean; message?: string };
      if (purchaseError.userCancelled) return { status: 'cancelled', message: 'Purchase cancelled. Pro remains locked.' };
      return { status: 'failed', message: purchaseError.message ?? 'The purchase could not be confirmed. Pro remains locked.' };
    } finally {
      setIsPurchasing(false);
    }
  };

  const restore = async (): Promise<BillingResult> => {
    setIsRestoring(true);
    setStatusMessage(undefined);
    try {
      const info = await Purchases.restorePurchases();
      setCustomerInfo(info);
      if (!hasPro(info)) return { status: 'not-found', message: 'No active Dilly Do Pro subscription was found for this store account.' };
      return { status: 'restored', message: 'Your active Pro subscription was restored.' };
    } catch (error) {
      return { status: 'failed', message: error instanceof Error ? error.message : 'The restore request could not be completed.' };
    } finally {
      setIsRestoring(false);
    }
  };

  const manage = async () => {
    if (Platform.OS === 'web') throw new Error('Manage your subscription in the store where you purchased it.');
    await Purchases.showManageSubscriptions();
  };

  const verifyPro = async () => {
    setCustomerInfo(undefined);
    setIsLoading(true);
    try {
      await Purchases.invalidateCustomerInfoCache();
      await ensureRevenueCatConfigured();
      const info = await Purchases.getCustomerInfo();
      setCustomerInfo(info);
      return hasPro(info);
    } catch {
      setCustomerInfo(undefined);
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const value = useMemo<SubscriptionContextValue>(() => ({
    isPro: hasPro(customerInfo),
    isLoading,
    isPurchasing,
    isRestoring,
    billingAvailable,
    monthlyPackage,
    yearlyPackage,
    statusMessage,
    purchase,
    restore,
    manage,
    verifyPro,
  }), [customerInfo, isLoading, isPurchasing, isRestoring, billingAvailable, monthlyPackage, yearlyPackage, statusMessage]);

  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useSubscription() {
  const value = useContext(Context);
  if (!value) throw new Error('useSubscription must be used inside SubscriptionProvider');
  return value;
}

export const isRevenueCatPreview = __DEV__ || Platform.OS === 'web' || Constants.executionEnvironment === 'storeClient';