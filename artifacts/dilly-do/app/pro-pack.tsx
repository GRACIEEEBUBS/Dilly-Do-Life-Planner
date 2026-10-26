import { Ionicons } from '@expo/vector-icons';
import { Stack, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { HomeModal as Modal } from '@/components/HomeExit';
import type { PurchasesPackage } from 'react-native-purchases';
import { Card, Header, Pill, Screen, styles } from '@/components/ui';
import { proThemes } from '@/data/proPack';
import { useColors } from '@/hooks/useColors';
import { isRevenueCatPreview, useSubscription } from '@/lib/revenuecat';

const freeBenefits = [
  'Daily planning, exact times, tasks, completion, and reminders',
  'A large Discover library with activities, hobbies, images, and basic matching',
  'Memories, goals, and the Long-term Projects file',
  '12 curated free colours, including Sunrise Glow and Apricot, and a personal colour builder',
];
const proBenefits = [
  'Important Projects to keep your priorities together',
  'Morning Focus: build routines, tick off steps, and use a peaceful focus timer',
  'Crazy Day: answer a quick quiz and get a schedule built around your goals',
  '18 extra colour combinations',
];

export default function ProPack() {
  const colors = useColors();
  const router = useRouter();
  const { isPro, isFreeAccess, isDeveloper, isLoading, isPurchasing, isRestoring, billingAvailable, monthlyPackage, yearlyPackage, statusMessage, purchase, restore, manage } = useSubscription();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [resultMessage, setResultMessage] = useState<string>();
  const [selectedTerm, setSelectedTerm] = useState<'monthly' | 'yearly'>('monthly');
  const effectiveTerm = selectedTerm === 'monthly' && !monthlyPackage && yearlyPackage ? 'yearly'
    : selectedTerm === 'yearly' && !yearlyPackage && monthlyPackage ? 'monthly' : selectedTerm;
  const selectedPackage: PurchasesPackage | undefined = effectiveTerm === 'yearly' ? yearlyPackage : monthlyPackage;
  const priceString = selectedPackage?.product.priceString;
  const productTitle = selectedPackage?.product.title;

  const completePurchase = async () => {
    setConfirmOpen(false);
    if (!selectedPackage) return;
    const result = await purchase(selectedPackage);
    setResultMessage(result.message);
  };

  const completeRestore = async () => {
    const result = await restore();
    setResultMessage(result.message);
  };

  if (isFreeAccess) return <Screen>
    <Stack.Screen options={{ headerShown: false }} />
    <Header eyebrow="FREE FOR NOW" title="Everything is open." />
    <Card>
      <Text style={{ color: colors.foreground, fontSize: 21, fontWeight: '900' }}>No subscription needed</Text>
      <Text style={{ color: colors.mutedForeground, lineHeight: 21, marginTop: 10 }}>Important Projects, Morning Focus, Crazy Day, and all colours are temporarily free for everyone. New subscriptions are paused.</Text>
      {proBenefits.map(item => <View key={item} style={local.benefitRow}><Ionicons name="checkmark-circle" size={20} color={colors.primary} /><Text style={{ color: colors.foreground, lineHeight: 19, marginLeft: 9, flex: 1 }}>{item}</Text></View>)}
      <Pressable accessibilityRole="button" onPress={() => router.replace('/')} style={[local.primaryButton, { backgroundColor: colors.primary }]}><Text style={{ color: colors.primaryForeground, fontWeight: '900' }}>Go to Home</Text></Pressable>
    </Card>
    {isPro && !isDeveloper ? <Card>
      <Text style={{ color: colors.mutedForeground, lineHeight: 20 }}>Free access does not cancel an existing store subscription. You can manage its renewal in your app store.</Text>
      <Pressable onPress={() => manage().catch(error => setResultMessage(error instanceof Error ? error.message : 'Could not open subscription settings.'))} style={[local.restoreButton, { borderColor: colors.primary }]}><Text style={{ color: colors.primary, fontWeight: '900' }}>Manage subscription</Text></Pressable>
      {resultMessage ? <Text accessibilityLiveRegion="polite" style={{ color: colors.mutedForeground }}>{resultMessage}</Text> : null}
    </Card> : null}
  </Screen>;

  return <Screen>
    <Stack.Screen options={{ headerShown: false }} />
    <Header eyebrow="OPTIONAL EXTRAS" title="Dilly Do Pro" action="Back" onAction={() => router.replace('/(tabs)/profile' as never)} />
    <Card style={{ backgroundColor: colors.secondary, borderColor: colors.primary }}>
      <View style={styles.row}><View style={[local.heroIcon, { backgroundColor: colors.card }]}><Ionicons name="sparkles" size={27} color={colors.primary} /></View><View style={{ flex: 1, marginLeft: 13 }}><Text style={[local.heroTitle, { color: colors.foreground }]}>More support for your day</Text><Text style={{ color: colors.mutedForeground, lineHeight: 20, marginTop: 5 }}>Important Projects, Morning Focus, personalized Crazy Day planning, and extra colours. Choose monthly or yearly.</Text></View></View>
      <View style={local.priceRow}><Pill active>{isDeveloper ? 'DEVELOPER ACCESS' : isPro ? 'PRO ACTIVE' : 'DILLY DO PRO'}</Pill><Text style={{ color: colors.mutedForeground, fontSize: 12 }}>Free stays complete</Text></View>
      {!isPro && (monthlyPackage || yearlyPackage) ? <View accessibilityRole="radiogroup" style={local.termRow}>
        {([['monthly', monthlyPackage], ['yearly', yearlyPackage]] as const).filter(([, item]) => Boolean(item)).map(([term, item]) =>
          <Pressable key={term} accessibilityRole="radio" accessibilityState={{ checked: effectiveTerm === term }} onPress={() => setSelectedTerm(term)} style={[local.termCard, { backgroundColor: effectiveTerm === term ? colors.secondary : colors.card, borderColor: effectiveTerm === term ? colors.primary : colors.border }]}>
            <Text style={{ color: colors.foreground, fontWeight: '900' }}>{term === 'monthly' ? 'Monthly' : 'Yearly'}</Text>
            <Text style={{ color: colors.primary, marginTop: 5, fontWeight: '800' }}>{item?.product.priceString}</Text>
          </Pressable>
        )}
      </View> : null}
      {!isPro ? <Pressable disabled={!billingAvailable || !selectedPackage || isLoading || isPurchasing} onPress={() => setConfirmOpen(true)} style={[local.primaryButton, { backgroundColor: colors.primary, opacity: billingAvailable && selectedPackage && !isLoading ? 1 : .5 }]}><Ionicons name="card-outline" size={18} color={colors.primaryForeground} /><Text style={{ color: colors.primaryForeground, fontWeight: '900', marginLeft: 7 }}>{isPurchasing ? 'Confirming payment…' : priceString ? `Subscribe for ${priceString} / ${effectiveTerm === 'yearly' ? 'year' : 'month'}` : 'Subscription unavailable'}</Text></Pressable> : null}
      {!isPro ? <Pressable disabled={!billingAvailable || isRestoring} onPress={completeRestore} style={[local.restoreButton, { borderColor: colors.primary }]}><Text style={{ color: colors.primary, fontWeight: '900' }}>{isRestoring ? 'Checking purchases…' : 'Restore subscription'}</Text></Pressable> : null}
      {isPro && !isDeveloper ? <Pressable onPress={() => manage().catch(error => setResultMessage(error instanceof Error ? error.message : 'Could not open subscription settings.'))} style={[local.restoreButton, { borderColor: colors.primary }]}><Text style={{ color: colors.primary, fontWeight: '900' }}>Manage subscription</Text></Pressable> : null}
      {isDeveloper ? <Text style={{ color: colors.mutedForeground, marginTop: 10 }}>Pro features are available to your verified developer account at no charge.</Text> : null}
      {productTitle && !isPro ? <Text style={{ color: colors.mutedForeground, fontSize: 12, lineHeight: 17, marginTop: 9 }}>{productTitle} · price and renewal terms are supplied by your app store.</Text> : null}
      {(resultMessage ?? statusMessage) ? <Text accessibilityLiveRegion="polite" style={{ color: colors.mutedForeground, fontSize: 12, lineHeight: 17, marginTop: 9 }}>{resultMessage ?? statusMessage}</Text> : null}
      {isRevenueCatPreview && !isPro ? <Text style={{ color: colors.mutedForeground, fontSize: 11, lineHeight: 16, marginTop: 7 }}>Preview builds do not grant Pro unless RevenueCat returns an active verified entitlement.</Text> : null}
    </Card>

    <Text style={[local.heading, { color: colors.foreground }]}>Included with Pro</Text>
    <Card>{proBenefits.map(item => <View key={item} style={local.benefitRow}><Ionicons name="checkmark-circle" size={20} color={colors.primary} /><Text style={{ color: colors.foreground, lineHeight: 19, marginLeft: 9, flex: 1 }}>{item}</Text></View>)}</Card>
    <Text style={[local.heading, { color: colors.foreground }]}>Always in your Free Pack</Text>
    <Card>{freeBenefits.map(item => <View key={item} style={local.benefitRow}><Ionicons name="checkmark-circle" size={20} color={colors.primary} /><Text style={{ color: colors.foreground, lineHeight: 19, marginLeft: 9, flex: 1 }}>{item}</Text></View>)}</Card>


    <Text style={[local.heading, { color: colors.foreground }]}>Pro colour lookbook</Text>
    <Card onPress={() => router.push('/themes' as never)} style={{ backgroundColor: colors.accent, borderColor: colors.accent }}>
      <View style={local.lookbook}>{proThemes.map(theme => <View key={theme.id} style={local.themeSquare}><View style={[local.themeHalf, { backgroundColor: theme.palette.primary }]} /><View style={[local.themeHalf, { backgroundColor: theme.palette.secondary }]} /></View>)}</View>
      <View style={[styles.row, { marginTop: 13 }]}><View style={{ flex: 1 }}><Text style={{ color: colors.foreground, fontWeight: '900', fontSize: 17 }}>Explore {proThemes.length} extra looks</Text><Text style={{ color: colors.mutedForeground, marginTop: 4 }}>Marigold, coral, berry, golden hour, and more.</Text></View><Ionicons name="chevron-forward" size={20} color={colors.primary} /></View>
    </Card>
    <Card>
      <View style={styles.row}><Ionicons name="shield-checkmark-outline" size={24} color={colors.primary} /><View style={{ flex: 1, marginLeft: 11 }}><Text style={{ color: colors.foreground, fontWeight: '900' }}>Verified access only</Text><Text style={{ color: colors.mutedForeground, lineHeight: 19, marginTop: 4 }}>RevenueCat confirms customer subscriptions. The developer account is verified separately. A cancelled, pending, expired, or failed customer payment never unlocks Pro.</Text></View></View>
    </Card>
    <Card>
      <View style={styles.row}><Ionicons name="wallet-outline" size={24} color={colors.primary} /><View style={{ flex: 1, marginLeft: 11 }}><Text style={{ color: colors.foreground, fontWeight: '900' }}>How you receive the money</Text><Text style={{ color: colors.mutedForeground, lineHeight: 19, marginTop: 4 }}>Apple and Google collect customer payments and send publisher proceeds to the bank account registered in App Store Connect and Google Play Console. RevenueCat verifies access and reports revenue; it does not hold or transfer the payout.</Text></View></View>
    </Card>
    <View style={local.legalRow}>
      <Pressable accessibilityRole="link" onPress={() => router.push('/privacy' as never)}><Text style={{ color: colors.primary, fontWeight: '800' }}>Privacy</Text></Pressable>
      <Text style={{ color: colors.mutedForeground }}>·</Text>
      <Pressable accessibilityRole="link" onPress={() => router.push('/terms' as never)}><Text style={{ color: colors.primary, fontWeight: '800' }}>Subscription terms</Text></Pressable>
    </View>
    <Modal visible={confirmOpen} transparent animationType="fade" onRequestClose={() => setConfirmOpen(false)}>
      <View style={local.modalBackdrop}>
        <View style={[local.modalCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Ionicons name="sparkles" size={30} color={colors.primary} />
          <Text style={[local.modalTitle, { color: colors.foreground }]}>Start Dilly Do Pro?</Text>
          <Text style={{ color: colors.mutedForeground, lineHeight: 20, marginTop: 8 }}>Your store will show the final price, renewal terms, and payment confirmation. Pro unlocks only after RevenueCat confirms the active entitlement.</Text>
          {priceString ? <Text style={{ color: colors.foreground, fontWeight: '900', fontSize: 18, marginTop: 12 }}>{priceString} / {effectiveTerm === 'yearly' ? 'year' : 'month'}</Text> : null}
          <Pressable onPress={completePurchase} style={[local.primaryButton, { backgroundColor: colors.primary }]}><Text style={{ color: colors.primaryForeground, fontWeight: '900' }}>Continue to store payment</Text></Pressable>
          <Pressable onPress={() => setConfirmOpen(false)} style={local.cancelButton}><Text style={{ color: colors.mutedForeground, fontWeight: '800' }}>Not now</Text></Pressable>
        </View>
      </View>
    </Modal>
  </Screen>;
}

const local = StyleSheet.create({
  heroIcon: { width: 52, height: 52, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  heroTitle: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 20, fontWeight: '900' },
  priceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 16 },
  primaryButton: { minHeight: 49, borderRadius: 15, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', marginTop: 15 },
  restoreButton: { minHeight: 47, borderRadius: 15, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', marginTop: 10 },
  termRow: { flexDirection: 'row', gap: 10, marginTop: 14 },
  termCard: { flex: 1, padding: 13, borderRadius: 14, borderWidth: 1.5 },
  heading: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 21, fontWeight: '900', marginTop: 8, marginBottom: 11 },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4, marginBottom: 11 },
  benefitRow: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 12 },
  featureIcon: { width: 47, height: 47, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  featureTitle: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 17, fontWeight: '900' },
  lookbook: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  legalRow: { flexDirection: 'row', justifyContent: 'center', gap: 16, marginBottom: 15 },
  themeSquare: { width: 31, height: 31, borderRadius: 7, overflow: 'hidden', flexDirection: 'row' },
  themeHalf: { width: '50%', height: '100%' },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(35, 24, 22, .55)', padding: 24, justifyContent: 'center' },
  modalCard: { borderWidth: 1, borderRadius: 22, padding: 22 },
  modalTitle: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 23, fontWeight: '900', marginTop: 12 },
  cancelButton: { minHeight: 44, alignItems: 'center', justifyContent: 'center', marginTop: 5 },
});