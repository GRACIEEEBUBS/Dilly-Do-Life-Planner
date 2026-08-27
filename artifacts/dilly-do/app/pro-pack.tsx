import { Ionicons } from '@expo/vector-icons';
import { Stack, useRouter } from 'expo-router';
import React from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { Card, Header, Pill, Screen, styles } from '@/components/ui';
import { proFeatures, proThemes } from '@/data/proPack';
import { useDillyDo } from '@/context/DillyDoContext';
import { useColors } from '@/hooks/useColors';

const freeBenefits = [
  'Daily planning, exact times, tasks, completion, and reminders',
  'A large Discover library with activities, hobbies, images, and basic matching',
  'Memories, goals, Important Projects, routines, and the Long-term Projects file',
  'Seasonal, classic, mature, and custom theme choices',
];

export default function ProPack() {
  const colors = useColors();
  const router = useRouter();
  const { proUnlocked } = useDillyDo();

  const explainBilling = () => Alert.alert(
    'One-time purchase setup needed',
    'Dilly Do Pro is designed as a one-time purchase, never a monthly subscription. Native in-app billing is not connected in this build yet, so this button will not pretend to charge or unlock anything.',
  );

  return <Screen>
    <Stack.Screen options={{ headerShown: false }} />
    <Header eyebrow="OPTIONAL EXTRAS" title="Dilly Do Pro" action="Back" onAction={() => router.replace('/(tabs)/profile' as never)} />
    <Card style={{ backgroundColor: colors.secondary, borderColor: colors.primary }}>
      <View style={styles.row}><View style={[local.heroIcon, { backgroundColor: colors.card }]}><Ionicons name="sparkles" size={27} color={colors.primary} /></View><View style={{ flex: 1, marginLeft: 13 }}><Text style={[local.heroTitle, { color: colors.foreground }]}>More room to make Dilly Do yours</Text><Text style={{ color: colors.mutedForeground, lineHeight: 20, marginTop: 5 }}>One optional pack. One purchase. No monthly subscription.</Text></View></View>
      <View style={local.priceRow}><Pill active>{proUnlocked ? 'PRO UNLOCKED' : 'ONE-TIME PURCHASE'}</Pill><Text style={{ color: colors.mutedForeground, fontSize: 12 }}>Free stays complete</Text></View>
      {!proUnlocked ? <Pressable onPress={explainBilling} style={[local.primaryButton, { backgroundColor: colors.primary }]}><Ionicons name="bag-handle-outline" size={18} color={colors.primaryForeground} /><Text style={{ color: colors.primaryForeground, fontWeight: '900', marginLeft: 7 }}>Purchase setup not connected</Text></Pressable> : null}
      {!proUnlocked ? <Text style={{ color: colors.mutedForeground, fontSize: 12, lineHeight: 17, marginTop: 9 }}>This is an honest preview of the pack. Dilly Do will only unlock Pro after a real native purchase provider is connected.</Text> : null}
    </Card>

    <Text style={[local.heading, { color: colors.foreground }]}>Your Free Pack remains complete</Text>
    <Card>{freeBenefits.map(item => <View key={item} style={local.benefitRow}><Ionicons name="checkmark-circle" size={20} color={colors.primary} /><Text style={{ color: colors.foreground, lineHeight: 19, marginLeft: 9, flex: 1 }}>{item}</Text></View>)}</Card>

    <View style={local.sectionRow}><Text style={[local.heading, { color: colors.foreground, marginBottom: 0 }]}>Planned for Pro</Text><Pill>ROADMAP</Pill></View>
    <Text style={{ color: colors.mutedForeground, lineHeight: 20, marginBottom: 12 }}>These are the expansion areas planned for the pack. They will only be sold as delivered features after native billing and the matching tools are ready.</Text>
    {proFeatures.map(feature => <Card key={feature.id}><View style={styles.row}><View style={[local.featureIcon, { backgroundColor: colors.secondary }]}><Ionicons name={feature.icon as keyof typeof Ionicons.glyphMap} size={23} color={colors.primary} /></View><View style={{ flex: 1, marginLeft: 12 }}><View style={styles.row}><Text style={[local.featureTitle, { color: colors.foreground, flex: 1 }]}>{feature.title}</Text><Text style={{ color: colors.primary, fontSize: 10, fontWeight: '900' }}>PLANNED PRO ✨</Text></View><Text style={{ color: colors.mutedForeground, lineHeight: 19, marginTop: 5 }}>{feature.description}</Text></View></View></Card>)}

    <Text style={[local.heading, { color: colors.foreground }]}>Pro theme lookbook</Text>
    <Card onPress={() => router.push('/themes' as never)} style={{ backgroundColor: colors.accent, borderColor: colors.accent }}>
      <View style={local.lookbook}>{proThemes.map(theme => <View key={theme.id} style={[local.themeDot, { backgroundColor: theme.palette.primary, borderColor: theme.palette.background }]} />)}</View>
      <View style={[styles.row, { marginTop: 13 }]}><View style={{ flex: 1 }}><Text style={{ color: colors.foreground, fontWeight: '900', fontSize: 17 }}>Explore {proThemes.length} extra looks</Text><Text style={{ color: colors.mutedForeground, marginTop: 4 }}>Cottage, bookstore, café, rainy day, weekend, and more.</Text></View><Ionicons name="chevron-forward" size={20} color={colors.primary} /></View>
    </Card>
    <Card>
      <View style={styles.row}><Ionicons name="shield-checkmark-outline" size={24} color={colors.primary} /><View style={{ flex: 1, marginLeft: 11 }}><Text style={{ color: colors.foreground, fontWeight: '900' }}>No pressure and no recurring bill</Text><Text style={{ color: colors.mutedForeground, lineHeight: 19, marginTop: 4 }}>Pro is an optional expansion. Your current planner, saved data, and free content do not disappear if you never buy it.</Text></View></View>
    </Card>
  </Screen>;
}

const local = StyleSheet.create({
  heroIcon: { width: 52, height: 52, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  heroTitle: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 20, fontWeight: '900' },
  priceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 16 },
  primaryButton: { minHeight: 49, borderRadius: 15, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', marginTop: 15 },
  heading: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 21, fontWeight: '900', marginTop: 8, marginBottom: 11 },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4, marginBottom: 11 },
  benefitRow: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 12 },
  featureIcon: { width: 47, height: 47, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  featureTitle: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 17, fontWeight: '900' },
  lookbook: { flexDirection: 'row', gap: 8 },
  themeDot: { width: 34, height: 34, borderRadius: 17, borderWidth: 4 },
});