import Constants from 'expo-constants';
import React, { createContext, ReactNode, useContext, useEffect, useMemo, useState } from 'react';
import { Platform } from 'react-native';
import Purchases, { CustomerInfo, PurchasesOfferings, PurchasesPackage } from 'react-native-purchases';

export const REVENUECAT_ENTITLEMENT_IDENTIFIER = 'pro';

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
  packageToPurchase?: PurchasesPackage;
  productTitle?: string;
  priceString?: string;
  statusMessage?: string;
  purchase: () => Promise<BillingResult>;
  restore: () => Promise<BillingResult>;
  refresh: () => Promise<void>;
};

const Context = createContext<SubscriptionContextValue | null>(null);
let configured = false;

function apiKeyForPlatform() {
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
  if (!apiKey) throw new Error('The store billing connection is not configured for this build.');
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
    await ensureRevenueCatConfigured();
    const [info, nextOfferings] = await Promise.all([Purchases.getCustomerInfo(), Purchases.getOfferings()]);
    setCustomerInfo(info);
    setOfferings(nextOfferings);
    setBillingAvailable(true);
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
        setBillingAvailable(false);
        setStatusMessage(error instanceof Error ? error.message : 'Store billing is not available yet.');
      })
      .finally(() => mounted && setIsLoading(false));
    return () => {
      mounted = false;
      if (configured) Purchases.removeCustomerInfoUpdateListener(listener);
    };
  }, []);

  const packageToPurchase = offerings?.current?.availablePackages[0];

  const purchase = async (): Promise<BillingResult> => {
    if (!packageToPurchase) return { status: 'not-found', message: 'The store has not supplied a Pro subscription package yet.' };
    setIsPurchasing(true);
    setStatusMessage(undefined);
    try {
      const result = await Purchases.purchasePackage(packageToPurchase);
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

  const refresh = async () => {
    setIsLoading(true);
    try {
      await Purchases.invalidateCustomerInfoCache();
      await load();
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
    packageToPurchase,
    productTitle: packageToPurchase?.product.title,
    priceString: packageToPurchase?.product.priceString,
    statusMessage,
    purchase,
    restore,
    refresh,
  }), [customerInfo, isLoading, isPurchasing, isRestoring, billingAvailable, packageToPurchase, statusMessage]);

  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useSubscription() {
  const value = useContext(Context);
  if (!value) throw new Error('useSubscription must be used inside SubscriptionProvider');
  return value;
}

export const isRevenueCatPreview = __DEV__ || Platform.OS === 'web' || Constants.executionEnvironment === 'storeClient';