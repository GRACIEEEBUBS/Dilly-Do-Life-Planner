import { Ionicons } from '@expo/vector-icons';
import { Stack, useRouter } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Card, Header, Pill, Screen } from '@/components/ui';
import { useDillyDo } from '@/context/DillyDoContext';
import { freeThemes, packLabel, proThemes, ThemeCollection } from '@/data/proPack';
import { useColors } from '@/hooks/useColors';
import { useSubscription } from '@/lib/revenuecat';
import baseColors, { customThemeSwatches, getAutoSeason, maturePalettes, readableForeground, seasonalPalettes } from '@/constants/colors';
import { PatternFill } from '@/components/PatternFill';

const filters = ['All', 'Free', 'Seasonal', 'Mature', 'Warm', 'Vibrant'];
const classicLooks: ThemeCollection[] = [
  { id: 'classic', name: 'Classic', collection: 'Everyday', pack: 'free', description: 'The original Dilly Do look.', palette: baseColors.light },
  { id: 'auto', name: 'Auto season', collection: 'Everyday', pack: 'free', description: 'Changes gently with the season.', palette: seasonalPalettes[getAutoSeason()] },
  { id: 'terracotta', name: 'Quiet Terracotta', collection: 'Everyday', pack: 'free', description: 'Warm and grounded.', palette: maturePalettes.terracotta },
];

export default function Themes() {
  const colors = useColors();
  const router = useRouter();
  const { theme, setTheme, customPalette, setCustomPalette } = useDillyDo();
  const { isPro, isLoading, verifyPro } = useSubscription();
  const [filter, setFilter] = useState('All');
  const [background, setBackground] = useState(customPalette?.background ?? customThemeSwatches.backgrounds[0]);
  const [primary, setPrimary] = useState(customPalette?.primary ?? customThemeSwatches.primaries[0]);
  const [accent, setAccent] = useState(customPalette?.accent ?? customThemeSwatches.accents[0]);
  useEffect(() => {
    if (customPalette) {
      setBackground(customPalette.background);
      setPrimary(customPalette.primary);
      setAccent(customPalette.accent);
    }
  }, [customPalette]);
  const allThemes = useMemo(() => [...freeThemes, ...proThemes].filter(item => filter === 'All' || (filter === 'Free' ? item.pack === 'free' : item.collection === filter)), [filter]);

  return <Screen>
    <Stack.Screen options={{ headerShown: false }} />
    <Header eyebrow="MAKE IT YOURS" title="Design your space" action="Back" onAction={() => router.replace('/(tabs)/profile' as never)} />
    <Card style={{ backgroundColor: colors.secondary, borderColor: colors.secondary }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}><View style={[local.heroIcon, { backgroundColor: colors.card }]}><Ionicons name="color-palette-outline" size={25} color={colors.primary} /></View><View style={{ flex: 1, marginLeft: 12 }}><Text style={[local.heroTitle, { color: colors.foreground }]}>Colour your planning space</Text><Text style={{ color: colors.mutedForeground, lineHeight: 19, marginTop: 4 }}>12 combinations are free, including Sunrise Glow and Apricot. Pro adds 18 more warm, vibrant looks.</Text></View></View>
    </Card>
    <View style={local.filters}>{filters.map(item => <Pressable accessibilityRole="button" accessibilityState={{ selected: filter === item }} key={item} onPress={() => setFilter(item)} style={[local.filter, { backgroundColor: filter === item ? colors.primary : colors.secondary }]}><Text style={{ color: filter === item ? colors.primaryForeground : colors.secondaryForeground, fontWeight: '800', fontSize: 12 }}>{item}</Text></Pressable>)}</View>
    <View style={local.sectionRow}><Text style={[local.heading, { color: colors.foreground }]}>{filter === 'All' ? 'All themes' : filter}</Text><Pill>{allThemes.length}</Pill></View>
    <Text style={{ color: colors.mutedForeground, fontSize: 13, lineHeight: 19, marginBottom: 14 }}>Each square shows the main colour on the left and the supporting colour on the right. Stripes and dots are part of the actual look.</Text>
    <View style={local.grid}>{allThemes.map(item => <ThemeCard key={item.id} item={item} selected={theme === item.id && (item.pack === 'free' || isPro)} unlocked={isPro} checking={isLoading && !isPro} onPress={async () => {
      if (item.pack === 'free') setTheme(item.id);
      else if (await verifyPro()) setTheme(item.id);
      else router.push('/pro-pack' as never);
    }} />)}</View>
    <Text style={[local.heading, { color: colors.foreground, marginTop: 18, marginBottom: 9 }]}>Familiar free looks</Text>
    <Text style={{ color: colors.mutedForeground, marginBottom: 12 }}>Your original choices are still here.</Text>
    <View style={local.grid}>{classicLooks.map(item => <ThemeCard key={item.id} item={item} selected={theme === item.id} unlocked checking={false} onPress={() => setTheme(item.id)} />)}</View>
    <Card>
      <Text style={{ color: colors.foreground, fontWeight: '900', fontSize: 17 }}>Build your own free combination</Text>
      <Text style={{ color: colors.mutedForeground, lineHeight: 19, marginTop: 4, marginBottom: 12 }}>Choose a light background, a main colour, and a soft accent. Your saved combination stays available on this device.</Text>
      <View style={local.customPreview}><View style={[local.customHalf, { backgroundColor: primary }]} /><View style={[local.customHalf, { backgroundColor: accent }]} /></View>
      <SwatchRow label="Background" values={customThemeSwatches.backgrounds} selected={background} onSelect={setBackground} />
      <SwatchRow label="Main colour" values={customThemeSwatches.primaries} selected={primary} onSelect={setPrimary} />
      <SwatchRow label="Soft accent" values={customThemeSwatches.accents} selected={accent} onSelect={setAccent} />
      <Pressable onPress={() => setCustomPalette({ ...seasonalPalettes.spring, background, card: background, primary, primaryForeground: readableForeground(primary), secondary: accent, accent, border: accent, input: accent })} style={[local.customButton, { backgroundColor: primary }]}>
        <Text style={{ color: readableForeground(primary), fontWeight: '900' }}>Use my combination</Text>
      </Pressable>
    </Card>
  </Screen>;
}

function SwatchRow({ label, values, selected, onSelect }: { label: string; values: readonly string[]; selected: string; onSelect: (value: string) => void }) {
  const colors = useColors();
  return <View style={{ marginBottom: 11 }}>
    <Text style={{ color: colors.mutedForeground, fontSize: 12, fontWeight: '800' }}>{label}</Text>
    <View style={local.swatchRow}>{values.map(value => <Pressable accessibilityRole="button" accessibilityState={{ selected: selected === value }} accessibilityLabel={`${label} ${value}`} key={value} onPress={() => onSelect(value)} style={[local.swatchChoice, { backgroundColor: value, borderColor: selected === value ? colors.foreground : colors.border }]}>{selected === value ? <Ionicons name="checkmark" size={18} color={readableForeground(value)} /> : null}</Pressable>)}</View>
  </View>;
}

function ThemeCard({ item, selected, unlocked, checking, onPress }: { item: ThemeCollection; selected: boolean; unlocked: boolean; checking: boolean; onPress: () => void }) {
  const colors = useColors();
  const locked = item.pack === 'pro' && !unlocked;
  return <Pressable disabled={checking && item.pack === 'pro'} accessibilityRole="button" accessibilityLabel={`${item.name} colour combination, ${packLabel(item.pack)}${locked ? ', locked until payment is confirmed' : ''}`} accessibilityState={{ selected, disabled: checking && item.pack === 'pro' }} onPress={onPress} style={[local.themeCard, { backgroundColor: colors.card, borderColor: selected ? colors.primary : colors.border, opacity: checking && item.pack === 'pro' ? .65 : 1 }]}>
    <View style={[local.preview, { borderColor: colors.border }]}>
      <View style={local.previewHalf}><PatternFill kind={item.pattern?.left ?? 'solid'} base={item.palette.background} colour={item.palette.primary} /></View>
      <View style={local.previewHalf}><PatternFill kind={item.pattern?.right ?? 'solid'} base={item.palette.background} colour={item.palette.secondary} /></View>
    </View>
    <View style={local.nameRow}><Text style={{ color: colors.foreground, fontWeight: '900', flex: 1 }}>{item.name}</Text>{locked ? <Ionicons name="lock-closed-outline" size={15} color={colors.mutedForeground} /> : selected ? <Ionicons name="checkmark-circle" size={17} color={colors.primary} /> : null}</View>
    <Text style={{ color: item.pack === 'pro' ? colors.primary : colors.mutedForeground, fontSize: 11, fontWeight: '900', marginTop: 4 }}>{packLabel(item.pack)} · {item.collection}</Text>
    <Text numberOfLines={2} style={{ color: colors.mutedForeground, fontSize: 11, lineHeight: 16, marginTop: 5 }}>{item.description}</Text>
  </Pressable>;
}

const local = StyleSheet.create({
  customButton: { minHeight: 47, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  swatchRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 9, marginTop: 7 },
  swatchChoice: { width: 42, height: 42, borderRadius: 10, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  customPreview: { width: 84, height: 84, flexDirection: 'row', borderRadius: 15, overflow: 'hidden', marginBottom: 17 },
  customHalf: { width: '50%', height: '100%' },
  heroIcon: { width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  heroTitle: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 18, fontWeight: '900' },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginBottom: 16 },
  filter: { paddingHorizontal: 12, paddingVertical: 9, borderRadius: 14 },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  heading: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 21, fontWeight: '900' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 6 },
  themeCard: { width: '48%', minHeight: 197, padding: 11, borderWidth: 1.5, borderRadius: 18, alignItems: 'flex-start' },
  preview: { width: 82, height: 82, borderRadius: 13, borderWidth: 1, overflow: 'hidden', flexDirection: 'row', alignSelf: 'center' },
  previewHalf: { width: '50%', height: '100%', overflow: 'hidden' },
  nameRow: { flexDirection: 'row', alignItems: 'center', marginTop: 10 },
});