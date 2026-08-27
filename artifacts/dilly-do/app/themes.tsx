import { Ionicons } from '@expo/vector-icons';
import { Stack, useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Card, Header, Pill, Screen } from '@/components/ui';
import { useDillyDo } from '@/context/DillyDoContext';
import { freeThemes, packLabel, proThemes, ThemeCollection } from '@/data/proPack';
import { useColors } from '@/hooks/useColors';

const filters = ['All', 'Seasonal', 'Everyday', 'Mature', 'Aesthetic', 'Special'];

export default function Themes() {
  const colors = useColors();
  const router = useRouter();
  const { theme, setTheme, proUnlocked } = useDillyDo();
  const [filter, setFilter] = useState('All');
  const allThemes = useMemo(() => [...freeThemes, ...proThemes].filter(item => filter === 'All' || item.collection === filter), [filter]);

  return <Screen>
    <Stack.Screen options={{ headerShown: false }} />
    <Header eyebrow="APPEARANCE" title="Themes" action="Back" onAction={() => router.replace('/(tabs)/profile' as never)} />
    <Card style={{ backgroundColor: colors.secondary, borderColor: colors.secondary }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}><View style={[local.heroIcon, { backgroundColor: colors.card }]}><Ionicons name="color-palette-outline" size={25} color={colors.primary} /></View><View style={{ flex: 1, marginLeft: 12 }}><Text style={[local.heroTitle, { color: colors.foreground }]}>One home for every look</Text><Text style={{ color: colors.mutedForeground, lineHeight: 19, marginTop: 4 }}>Free themes stay yours. Pro adds a larger lookbook without changing the planner you already have.</Text></View></View>
    </Card>
    <View style={local.filters}>{filters.map(item => <Pressable accessibilityRole="button" accessibilityState={{ selected: filter === item }} key={item} onPress={() => setFilter(item)} style={[local.filter, { backgroundColor: filter === item ? colors.primary : colors.secondary }]}><Text style={{ color: filter === item ? colors.primaryForeground : colors.secondaryForeground, fontWeight: '800', fontSize: 12 }}>{item}</Text></Pressable>)}</View>
    <View style={local.sectionRow}><Text style={[local.heading, { color: colors.foreground }]}>{filter === 'All' ? 'All themes' : filter}</Text><Pill>{allThemes.length}</Pill></View>
    <View style={local.grid}>{allThemes.map(item => <ThemeCard key={item.id} item={item} selected={theme === item.id} unlocked={proUnlocked} onPress={() => {
      if (item.pack === 'free' || proUnlocked) setTheme(item.id);
      else router.push('/pro-pack' as never);
    }} />)}</View>
    <Card onPress={() => router.push('/(tabs)/profile' as never)}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}><Ionicons name="options-outline" size={23} color={colors.primary} /><View style={{ flex: 1, marginLeft: 11 }}><Text style={{ color: colors.foreground, fontWeight: '900' }}>Build your own free combination</Text><Text style={{ color: colors.mutedForeground, marginTop: 4 }}>The custom palette builder remains in More under Your profile.</Text></View><Ionicons name="chevron-forward" size={19} color={colors.mutedForeground} /></View>
    </Card>
  </Screen>;
}

function ThemeCard({ item, selected, unlocked, onPress }: { item: ThemeCollection; selected: boolean; unlocked: boolean; onPress: () => void }) {
  const colors = useColors();
  const locked = item.pack === 'pro' && !unlocked;
  return <Pressable accessibilityRole="button" accessibilityLabel={`${item.name} theme, ${packLabel(item.pack)}${locked ? ', locked' : ''}`} accessibilityState={{ selected }} onPress={onPress} style={[local.themeCard, { backgroundColor: colors.card, borderColor: selected ? colors.primary : colors.border }]}>
    <View style={[local.preview, { backgroundColor: item.palette.background }]}><View style={[local.swatch, { backgroundColor: item.palette.primary }]} /><View style={[local.swatch, { backgroundColor: item.palette.secondary }]} /><View style={[local.swatch, { backgroundColor: item.palette.background, borderColor: item.palette.primary }]} /></View>
    <View style={local.nameRow}><Text style={{ color: colors.foreground, fontWeight: '900', flex: 1 }}>{item.name}</Text>{locked ? <Ionicons name="lock-closed-outline" size={15} color={colors.mutedForeground} /> : selected ? <Ionicons name="checkmark-circle" size={17} color={colors.primary} /> : null}</View>
    <Text style={{ color: item.pack === 'pro' ? colors.primary : colors.mutedForeground, fontSize: 11, fontWeight: '900', marginTop: 4 }}>{packLabel(item.pack)} · {item.collection}</Text>
    <Text numberOfLines={2} style={{ color: colors.mutedForeground, fontSize: 11, lineHeight: 16, marginTop: 5 }}>{item.description}</Text>
  </Pressable>;
}

const local = StyleSheet.create({
  heroIcon: { width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  heroTitle: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 18, fontWeight: '900' },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginBottom: 16 },
  filter: { paddingHorizontal: 12, paddingVertical: 9, borderRadius: 14 },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  heading: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 21, fontWeight: '900' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 6 },
  themeCard: { width: '48%', minHeight: 176, padding: 11, borderWidth: 1.5, borderRadius: 18 },
  preview: { height: 56, borderRadius: 13, padding: 10, flexDirection: 'row', alignItems: 'center', gap: 7 },
  swatch: { width: 20, height: 20, borderRadius: 10, borderWidth: 1 },
  nameRow: { flexDirection: 'row', alignItems: 'center', marginTop: 10 },
});