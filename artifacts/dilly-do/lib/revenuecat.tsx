import Constants from 'expo-constants';
import React, { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';
import Purchases, { CustomerInfo, PurchasesOfferings, PurchasesPackage } from 'react-native-purchases';
import { TEMPORARY_FREE_ACCESS } from '@/config/access';

export const REVENUECAT_ENTITLEMENT_IDENTIFIER = 'dilly_do_pro';

type BillingResult = {
  status: 'purchased' | 'restored' | 'cancelled' | 'failed' | 'not-found';
  message: string;
};

type SubscriptionContextValue = {
  isPro: boolean;
  isFreeAccess: boolean;
  hasFeatureAccess: boolean;
  isDeveloper: boolean;
  identityVerified: boolean;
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
  verifyFeatureAccess: () => Promise<boolean>;
  identify: (userId: string | null) => Promise<boolean>;
  setDeveloperAccess: (userId: string | null, granted: boolean) => void;
};

const Context = createContext<SubscriptionContextValue | null>(null);
const supportsStoreBilling = (Platform.OS === 'ios' || Platform.OS === 'android') &&
  Constants.executionEnvironment !== 'storeClient';
let configured = false;
let configurationPromise: Promise<void> | null = null;
let serializedOperations: Promise<unknown> = Promise.resolve();

function serialize<T>(operation: () => Promise<T>): Promise<T> {
  const result = serializedOperations.then(operation, operation);
  serializedOperations = result.then(() => undefined, () => undefined);
  return result;
}

function apiKeyForPlatform() {
  if (Platform.OS === 'android') return process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_API_KEY;
  if (Platform.OS === 'ios') return process.env.EXPO_PUBLIC_REVENUECAT_IOS_API_KEY;
  return undefined;
}

async function ensureRevenueCatConfigured() {
  if (!supportsStoreBilling) {
    throw new Error(Constants.executionEnvironment === 'storeClient'
      ? 'Subscription verification requires a native development or store build. Expo Go does not unlock Pro.'
      : 'Subscriptions are available in the native app stores.');
  }
  if (configured) return;
  if (!configurationPromise) {
    configurationPromise = (async () => {
      if (await Purchases.isConfigured()) {
        configured = true;
        return;
      }
      const apiKey = apiKeyForPlatform();
      if (!apiKey) throw new Error('The store billing connection is not configured for this build.');
      Purchases.setLogLevel(__DEV__ ? Purchases.LOG_LEVEL.DEBUG : Purchases.LOG_LEVEL.WARN);
      Purchases.configure({ apiKey });
      configured = true;
    })().catch(error => {
      configurationPromise = null;
      throw error;
    });
  }
  await configurationPromise;
}

const hasPro = (info?: CustomerInfo) => Boolean(info?.entitlements.active[REVENUECAT_ENTITLEMENT_IDENTIFIER]);

export function SubscriptionProvider({ children }: { children: ReactNode }) {
  const [customerInfo, setCustomerInfo] = useState<CustomerInfo>();
  const [offerings, setOfferings] = useState<PurchasesOfferings>();
  const [isLoading, setIsLoading] = useState(true);
  const [isPurchasing, setIsPurchasing] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);
  const [billingAvailable, setBillingAvailable] = useState(false);
  const [identityVerified, setIdentityVerified] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string>();
  const [developerAccess, setDeveloperAccessState] = useState<{ userId: string; granted: boolean } | null>(null);
  const setDeveloperAccess = useCallback((userId: string | null, granted: boolean) => {
    setDeveloperAccessState(userId && granted ? { userId, granted: true } : null);
  }, []);
  const identityGeneration = useRef(0);
  const desiredUserId = useRef<string | null>(null);
  const verifiedUserId = useRef<string | null>(null);
  const activeRevenueCatUserId = useRef<string | null>(null);
  const identityVerifiedRef = useRef(false);
  const identityAttempt = useRef<{ userId: string | null; promise: Promise<boolean> } | null>(null);

  const isCurrentIdentity = (generation: number, userId: string | null) =>
    generation === identityGeneration.current && desiredUserId.current === userId;
  const failClosed = (generation: number, userId: string | null, message: string) => {
    if (!isCurrentIdentity(generation, userId)) return;
    identityVerifiedRef.current = false;
    verifiedUserId.current = null;
    activeRevenueCatUserId.current = null;
    setIdentityVerified(false);
    setCustomerInfo(undefined);
    setBillingAvailable(false);
    setIsLoading(false);
    setStatusMessage(message);
  };

  const identify = useCallback((userId: string | null): Promise<boolean> => {
    if (!supportsStoreBilling) {
      identityVerifiedRef.current = false;
      setIdentityVerified(false);
      setCustomerInfo(undefined);
      setBillingAvailable(false);
      setIsLoading(false);
      setStatusMessage(Constants.executionEnvironment === 'storeClient'
        ? 'Subscription verification requires a native development or store build. Expo Go does not unlock Pro.'
        : 'Subscriptions are available in the native app stores.');
      return Promise.resolve(false);
    }
    if (identityVerifiedRef.current && verifiedUserId.current === userId) return Promise.resolve(true);
    if (identityAttempt.current?.userId === userId) return identityAttempt.current.promise;

    const generation = ++identityGeneration.current;
    desiredUserId.current = userId;
    identityVerifiedRef.current = false;
    verifiedUserId.current = null;
    activeRevenueCatUserId.current = null;
    setIdentityVerified(false);
    setCustomerInfo(undefined);
    setBillingAvailable(false);
    setIsLoading(true);
    setStatusMessage(undefined);

    const promise = serialize(async () => {
      if (!isCurrentIdentity(generation, userId)) return false;
      await ensureRevenueCatConfigured();
      if (!isCurrentIdentity(generation, userId)) return false;

      const wasAnonymous = await Purchases.isAnonymous();
      const currentAppUserId = await Purchases.getAppUserID();
      let info: CustomerInfo;
      if (userId) {
        info = !wasAnonymous && currentAppUserId === userId
          ? await Purchases.getCustomerInfo()
          : (await Purchases.logIn(userId)).customerInfo;
      } else {
        info = wasAnonymous
          ? await Purchases.getCustomerInfo()
          : await Purchases.logOut();
      }

      const currentRevenueCatUserId = await Purchases.getAppUserID();
      if (!isCurrentIdentity(generation, userId)) return false;
      if (userId && currentRevenueCatUserId !== userId) {
        throw new Error('The store could not verify the subscription for this account.');
      }

      activeRevenueCatUserId.current = currentRevenueCatUserId;
      verifiedUserId.current = userId;
      identityVerifiedRef.current = true;
      setIdentityVerified(true);
      setCustomerInfo(info);
      setStatusMessage(undefined);

      try {
        const nextOfferings = await Purchases.getOfferings();
        const confirmedRevenueCatUserId = await Purchases.getAppUserID();
        if (
          !isCurrentIdentity(generation, userId) ||
          confirmedRevenueCatUserId !== activeRevenueCatUserId.current
        ) return false;
        setOfferings(nextOfferings);
        setBillingAvailable(true);
      } catch (error) {
        if (isCurrentIdentity(generation, userId)) {
          setBillingAvailable(false);
          setStatusMessage(error instanceof Error ? error.message : 'Store products could not be loaded.');
        }
      }
      if (isCurrentIdentity(generation, userId)) setIsLoading(false);
      return true;
    }).catch(error => {
      if (isCurrentIdentity(generation, userId)) {
        identityVerifiedRef.current = false;
        verifiedUserId.current = null;
        activeRevenueCatUserId.current = null;
        setIdentityVerified(false);
        setCustomerInfo(undefined);
        setBillingAvailable(false);
        setIsLoading(false);
        setStatusMessage(error instanceof Error ? error.message : 'Could not verify this account’s subscription. Access is paused.');
      }
      return false;
    });

    identityAttempt.current = { userId, promise };
    void promise.finally(() => {
      if (identityAttempt.current?.promise === promise) identityAttempt.current = null;
    });
    return promise;
  }, []);

  const refresh = useCallback(async (invalidate = false): Promise<CustomerInfo | undefined> => {
    if (!supportsStoreBilling || !identityVerifiedRef.current) return undefined;
    const generation = identityGeneration.current;
    const userId = verifiedUserId.current;
    setIsLoading(true);
    try {
      return await serialize(async () => {
        if (!isCurrentIdentity(generation, userId) || !identityVerifiedRef.current) return undefined;
        await ensureRevenueCatConfigured();
        if (invalidate) await Purchases.invalidateCustomerInfoCache();
        const [info, nextOfferings, revenueCatUserId] = await Promise.all([
          Purchases.getCustomerInfo(),
          Purchases.getOfferings(),
          Purchases.getAppUserID(),
        ]);
        if (!isCurrentIdentity(generation, userId) || !identityVerifiedRef.current) return undefined;
        if (revenueCatUserId !== activeRevenueCatUserId.current) {
          failClosed(generation, userId, 'The store account changed unexpectedly. Pro is locked until this account can be verified again.');
          return undefined;
        }
        setCustomerInfo(info);
        setOfferings(nextOfferings);
        setBillingAvailable(true);
        setStatusMessage(undefined);
        return info;
      });
    } catch (error) {
      failClosed(generation, userId, error instanceof Error ? error.message : 'Could not verify Pro. Access is paused.');
      return undefined;
    } finally {
      if (isCurrentIdentity(generation, userId)) setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!supportsStoreBilling) {
      setIsLoading(false);
      setBillingAvailable(false);
      setStatusMessage(Constants.executionEnvironment === 'storeClient'
        ? 'Subscription verification requires a native development or store build. Expo Go does not unlock Pro.'
        : 'Subscriptions are available in the native app stores.');
      return;
    }

    let mounted = true;
    const listener = () => {
      const generation = identityGeneration.current;
      const userId = verifiedUserId.current;
      if (!identityVerifiedRef.current) return;
      void serialize(async () => {
        if (!mounted || !isCurrentIdentity(generation, userId) || !identityVerifiedRef.current) return;
        const [latestInfo, revenueCatUserId] = await Promise.all([
          Purchases.getCustomerInfo(),
          Purchases.getAppUserID(),
        ]);
        if (!mounted || !isCurrentIdentity(generation, userId) || !identityVerifiedRef.current) return;
        if (revenueCatUserId !== activeRevenueCatUserId.current) {
          failClosed(generation, userId, 'The store account changed unexpectedly. Pro is locked until this account can be verified again.');
          return;
        }
        setCustomerInfo(latestInfo);
      }).catch(() => {
        if (mounted) failClosed(generation, userId, 'Could not verify Pro. Access is paused until this account can be checked again.');
      });
    };

    void ensureRevenueCatConfigured().then(() => {
      if (!mounted) return;
      Purchases.addCustomerInfoUpdateListener(listener);
    }).catch(error => {
      if (!mounted) return;
      setIsLoading(false);
      setBillingAvailable(false);
      setStatusMessage(error instanceof Error ? error.message : 'Store billing is not available yet.');
    });

    return () => {
      mounted = false;
      if (configured) Purchases.removeCustomerInfoUpdateListener(listener);
    };
  }, []);

  useEffect(() => {
    if (!supportsStoreBilling) return;
    const recheck = () => { void refresh(true); };
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') recheck();
    });
    const interval = setInterval(() => {
      if (AppState.currentState === 'active') recheck();
    }, 5 * 60 * 1000);
    return () => { subscription.remove(); clearInterval(interval); };
  }, [refresh]);

  const monthlyPackage = offerings?.current?.availablePackages.find(item => item.identifier === '$rc_monthly');
  const yearlyPackage = offerings?.current?.availablePackages.find(item => item.identifier === '$rc_annual');

  const purchase = useCallback(async (selectedPackage: PurchasesPackage): Promise<BillingResult> => {
    if (TEMPORARY_FREE_ACCESS) return { status: 'failed', message: 'Everything is free for now. New subscriptions are paused.' };
    if (!identityVerifiedRef.current) return { status: 'failed', message: 'Subscription access is paused while this account is being verified.' };
    if (!supportsStoreBilling) return { status: 'failed', message: 'Subscriptions are unavailable in this preview.' };
    if (!offerings?.current?.availablePackages.some(item => item.identifier === selectedPackage.identifier)) {
      return { status: 'not-found', message: 'The selected subscription is not currently available from the store.' };
    }
    const generation = identityGeneration.current;
    const userId = verifiedUserId.current;
    setIsPurchasing(true);
    setStatusMessage(undefined);
    try {
      const result = await serialize(async () => {
        if (!isCurrentIdentity(generation, userId) || !identityVerifiedRef.current) return null;
        const purchaseResult = await Purchases.purchasePackage(selectedPackage);
        const revenueCatUserId = await Purchases.getAppUserID();
        if (!isCurrentIdentity(generation, userId) || !identityVerifiedRef.current) return null;
        if (revenueCatUserId !== activeRevenueCatUserId.current) {
          failClosed(generation, userId, 'The store account changed unexpectedly. Pro is locked until this account can be verified again.');
          return null;
        }
        setCustomerInfo(purchaseResult.customerInfo);
        if (!hasPro(purchaseResult.customerInfo)) {
          return { status: 'failed', message: 'Payment finished without an active Pro entitlement. Nothing was unlocked.' } as BillingResult;
        }
        return { status: 'purchased', message: 'Payment confirmed. Dilly Do Pro is now active.' } as BillingResult;
      });
      return result ?? { status: 'failed', message: 'Your account changed during purchase verification. Please check Pro again.' };
    } catch (error) {
      const purchaseError = error as { userCancelled?: boolean; message?: string };
      if (purchaseError.userCancelled) return { status: 'cancelled', message: 'Purchase cancelled. Pro remains locked.' };
      return { status: 'failed', message: purchaseError.message ?? 'The purchase could not be confirmed. Pro remains locked.' };
    } finally {
      setIsPurchasing(false);
    }
  }, [offerings]);

  const restore = useCallback(async (): Promise<BillingResult> => {
    if (!identityVerifiedRef.current) return { status: 'failed', message: 'Subscription access is paused while this account is being verified.' };
    if (!supportsStoreBilling) return { status: 'failed', message: 'Subscriptions are unavailable in this preview.' };
    const generation = identityGeneration.current;
    const userId = verifiedUserId.current;
    setIsRestoring(true);
    setStatusMessage(undefined);
    try {
      const info = await serialize(async () => {
        if (!isCurrentIdentity(generation, userId) || !identityVerifiedRef.current) return undefined;
        const restoredInfo = await Purchases.restorePurchases();
        const revenueCatUserId = await Purchases.getAppUserID();
        if (!isCurrentIdentity(generation, userId) || !identityVerifiedRef.current) return undefined;
        if (revenueCatUserId !== activeRevenueCatUserId.current) {
          failClosed(generation, userId, 'The store account changed unexpectedly. Pro is locked until this account can be verified again.');
          return undefined;
        }
        setCustomerInfo(restoredInfo);
        return restoredInfo;
      });
      if (!info) return { status: 'failed', message: 'Your account changed during restore. Please check Pro again.' };
      if (!hasPro(info)) return { status: 'not-found', message: 'No active Dilly Do Pro subscription was found for this store account.' };
      return { status: 'restored', message: 'Your active Pro subscription was restored.' };
    } catch (error) {
      return { status: 'failed', message: error instanceof Error ? error.message : 'The restore request could not be completed.' };
    } finally {
      setIsRestoring(false);
    }
  }, []);

  const manage = useCallback(async () => {
    if (!identityVerifiedRef.current) throw new Error('Subscription access is paused while this account is being verified.');
    if (!supportsStoreBilling) throw new Error('Manage your subscription in the native app store where you purchased it.');
    await Purchases.showManageSubscriptions();
  }, []);

  const verifyPro = useCallback(async () => {
    if (developerAccess?.granted) return true;
    const verifiedCustomerInfo = await refresh(true);
    return identityVerifiedRef.current && hasPro(verifiedCustomerInfo);
  }, [developerAccess, refresh]);

  const verifyFeatureAccess = useCallback(async () => {
    if (TEMPORARY_FREE_ACCESS) return true;
    return verifyPro();
  }, [verifyPro]);

  const value = useMemo<SubscriptionContextValue>(() => ({
    isPro: Boolean(developerAccess?.granted) || (supportsStoreBilling && identityVerified && hasPro(customerInfo)),
    isFreeAccess: TEMPORARY_FREE_ACCESS,
    hasFeatureAccess: TEMPORARY_FREE_ACCESS || Boolean(developerAccess?.granted) || (supportsStoreBilling && identityVerified && hasPro(customerInfo)),
    isDeveloper: Boolean(developerAccess?.granted),
    identityVerified,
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
    verifyFeatureAccess,
    identify,
    setDeveloperAccess,
  }), [customerInfo, developerAccess, identityVerified, isLoading, isPurchasing, isRestoring, billingAvailable, monthlyPackage, yearlyPackage, statusMessage, identify, purchase, restore, manage, verifyPro, verifyFeatureAccess, setDeveloperAccess]);

  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useSubscription() {
  const value = useContext(Context);
  if (!value) throw new Error('useSubscription must be used inside SubscriptionProvider');
  return value;
}

export const isRevenueCatPreview = __DEV__ || Platform.OS === 'web' || Constants.executionEnvironment === 'storeClient';
export const isRevenueCatBillingSupported = supportsStoreBilling;