import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useColors } from '@/hooks/useColors';
import { useDillyDo } from '@/context/DillyDoContext';
import { customThemeSwatches, getAutoSeason, matureLabels, maturePalettes, readableForeground, seasonalPalettes, seasonLabels, ThemeName } from '@/constants/colors';
import { BubbleButton, Card, Field, Header, Screen } from '@/components/ui';
import { ActivityOnboarding } from '@/components/ActivityOnboarding';

const themeOptions: ThemeName[] = ['auto', 'spring', 'summer', 'fall', 'winter', 'easter', 'christmas', 'classic', 'ink', 'olive', 'terracotta', 'coastal', 'plum', 'custom'];

export default function Profile() {
  const colors = useColors();
  const { displayName, setDisplayName, theme, setTheme, customPalette, setCustomPalette, projects, importantProjects, longTermProjects, bucket, savedHobbies, tasks, chosenActivityIds, updateActivityChoices } = useDillyDo();
  const [activityChooserOpen, setActivityChooserOpen] = useState(false);
  const [customBackground, setCustomBackground] = useState(customPalette?.background ?? customThemeSwatches.backgrounds[0]);
  const [customPrimary, setCustomPrimary] = useState(customPalette?.primary ?? customThemeSwatches.primaries[0]);
  const [customAccent, setCustomAccent] = useState(customPalette?.accent ?? customThemeSwatches.accents[0]);
  const selectedTheme: ThemeName | null = themeOptions.includes(theme as ThemeName) ? theme as ThemeName : null;
  useEffect(() => {
    if (!customPalette) return;
    setCustomBackground(customPalette.background);
    setCustomPrimary(customPalette.primary);
    setCustomAccent(customPalette.accent);
  }, [customPalette]);
  const customPreview = { ...seasonalPalettes.spring, background: customBackground, card: customBackground, primary: customPrimary, primaryForeground: readableForeground(customPrimary), secondary: customAccent, accent: customAccent, border: customAccent, input: customAccent };
  return <>
    <Screen>
      <Header eyebrow="SETTINGS & MORE" title="Your space." />
      <Text style={[local.heading, { color: colors.foreground, marginTop: 0 }]}>Keep the useful things close</Text>
      <Text style={{ color: colors.mutedForeground, lineHeight: 20, marginBottom: 12 }}>Your daily planner stays simple. These spaces are here when you want to go a little deeper.</Text>
      <MenuCard icon="briefcase-outline" title="Long-term Projects" detail={`${longTermProjects.filter(project => !project.archived).length} active · keep a bigger project moving`} onPress={() => router.push('/long-term-projects' as never)} />
      <MenuCard icon="color-palette-outline" title="Themes" detail="Browse every seasonal, everyday, and Pro look in one place" onPress={() => router.push('/themes' as never)} />
      <MenuCard icon="sparkles-outline" title="Dilly Do Pro" detail="A one-time pack for more themes and deeper planning" onPress={() => router.push('/pro-pack' as never)} accent />
      <MenuCard icon="star-outline" title="Important Projects" detail={`${importantProjects.length} saved priorities`} onPress={() => router.push('/important-projects' as never)} />
      <MenuCard icon="sunny-outline" title="Morning & Focus" detail="Routines, reminders, and a quiet timer" onPress={() => router.push('/focus' as never)} />
      <Text style={[local.heading, { color: colors.foreground }]}>Your profile</Text>
      <Card style={{ backgroundColor: colors.accent, borderColor: colors.accent }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}><View style={[local.avatar, { backgroundColor: colors.card }]}><Text style={{ color: colors.primary, fontSize: 22, fontWeight: '800' }}>{displayName[0]?.toUpperCase()}</Text></View><View style={{ marginLeft: 13 }}><Text style={{ color: colors.foreground, fontSize: 19, fontWeight: '700' }}>Hi, {displayName}</Text><Text style={{ color: colors.mutedForeground, marginTop: 3 }}>Your planner, your pace.</Text></View></View>
        <Field value={displayName} onChangeText={setDisplayName} placeholder="Your name" />
      </Card>
      <Card onPress={() => setActivityChooserOpen(true)}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View style={[local.choiceIcon, { backgroundColor: colors.secondary }]}><Ionicons name="sparkles-outline" size={23} color={colors.primary} /></View>
          <View style={{ marginLeft: 12, flex: 1 }}>
            <Text style={{ color: colors.foreground, fontWeight: '800', fontSize: 16 }}>My activity choices</Text>
            <Text style={{ color: colors.mutedForeground, marginTop: 4 }}>{chosenActivityIds.length ? `${chosenActivityIds.length} selected · Update what shapes your suggestions` : 'Choose interests to shape your suggestions'}</Text>
          </View>
          <Ionicons name="chevron-forward" size={19} color={colors.mutedForeground} />
        </View>
      </Card>
      <Text style={[local.heading, { color: colors.foreground }]}>Colour combinations</Text>
      <Text style={{ color: colors.mutedForeground, lineHeight: 20, marginBottom: 13 }}>Choose a seasonal atmosphere, a mature everyday palette, or make your own light and readable combination.</Text>
      <View style={local.themeGrid}>{themeOptions.map(id => {
        const palette = id === 'auto' ? seasonalPalettes[getAutoSeason()] : id === 'classic' ? seasonalPalettes.spring : id === 'custom' ? customPreview : id in seasonalPalettes ? seasonalPalettes[id as keyof typeof seasonalPalettes] : maturePalettes[id as keyof typeof maturePalettes];
        const label = id === 'custom' ? 'Pick your own' : id in matureLabels ? matureLabels[id as keyof typeof matureLabels] : seasonLabels[id as keyof typeof seasonLabels];
        return <BubbleButton key={id} onPress={() => id === 'custom' ? setCustomPalette(customPreview) : setTheme(id)} style={[local.themeCard, { backgroundColor: colors.card, borderColor: selectedTheme === id ? colors.primary : colors.border }]}><View style={[local.preview, { backgroundColor: palette.background, borderColor: palette.border }]}><View style={local.previewTop}><View style={[local.previewDot, { backgroundColor: palette.primary }]} /><Text style={{ color: palette.foreground, fontSize: 9, fontWeight: '800' }}>TODAY</Text><Ionicons name={(id === 'custom' ? 'color-palette-outline' : id === 'auto' ? 'sparkles-outline' : id === 'classic' ? 'heart-outline' : id === 'easter' ? 'ellipse-outline' : id === 'christmas' ? 'star-outline' : id === 'summer' ? 'sunny-outline' : id === 'winter' ? 'snow-outline' : id === 'fall' ? 'leaf-outline' : 'flower-outline') as keyof typeof Ionicons.glyphMap} size={13} color={palette.primary} /></View><View style={[local.previewCard, { backgroundColor: palette.card, borderColor: palette.border }]}><Text style={{ color: palette.foreground, fontSize: 10, fontWeight: '800' }}>A little plan</Text><View style={[local.previewProgress, { backgroundColor: palette.secondary }]}><View style={[local.previewProgressFill, { backgroundColor: palette.primary }]} /></View><View style={[local.previewButton, { backgroundColor: palette.primary }]} /></View></View><View style={local.themeNameRow}><Text style={{ color: colors.foreground, fontWeight: '800' }}>{label}</Text>{selectedTheme === id && <Ionicons name="checkmark-circle" size={16} color={colors.primary} />}</View><Text style={{ color: colors.mutedForeground, fontSize: 11, marginTop: 4 }}>{id === 'auto' ? `Currently ${getAutoSeason() === 'christmas' ? 'Winter & Christmas' : seasonLabels[getAutoSeason()]}` : id === 'custom' ? 'Build a personal combination' : id in matureLabels ? 'A mature everyday palette' : id === 'classic' ? 'The original Dilly Do palette' : `${label} atmosphere`}</Text></BubbleButton>;
      })}</View>
      <Card>
        <Text style={{ color: colors.foreground, fontWeight: '900', fontSize: 17 }}>Pick your own combination</Text><Text style={{ color: colors.mutedForeground, lineHeight: 19, marginTop: 4, marginBottom: 12 }}>Choose one light background, one main colour, and one soft accent. Dilly Do keeps the text contrast safe.</Text>
        <SwatchRow label="Background" values={customThemeSwatches.backgrounds} selected={customBackground} onSelect={setCustomBackground} />
        <SwatchRow label="Main colour" values={customThemeSwatches.primaries} selected={customPrimary} onSelect={setCustomPrimary} />
        <SwatchRow label="Soft accent" values={customThemeSwatches.accents} selected={customAccent} onSelect={setCustomAccent} />
        <Pressable onPress={() => setCustomPalette(customPreview)} style={[local.customButton, { backgroundColor: customPrimary }]}><Text style={{ color: customPreview.primaryForeground, fontWeight: '900' }}>Use my combination</Text></Pressable>
      </Card>
      <Text style={[local.heading, { color: colors.foreground }]}>Your Dilly Do</Text>
      <Card><Stat icon="checkmark-circle-outline" label="Tasks saved" value={String(tasks.length)} /><Stat icon="folder-open-outline" label="Projects" value={String(projects.length)} /><Stat icon="star-outline" label="Important Projects" value={String(importantProjects.length)} /><Stat icon="heart-outline" label="Saved hobbies" value={String(savedHobbies.length)} /><Stat icon="trophy-outline" label="Bucket list" value={String(bucket.length)} /></Card>
       <Card onPress={() => Alert.alert('Privacy', 'Your tasks, projects, Important Projects, journal, routines, saved hobbies, and themes are stored locally on this device. An AI request is sent to the Dilly Do service only when you choose Refine with AI.') }><View style={{ flexDirection: 'row', alignItems: 'center' }}><Ionicons name="shield-checkmark-outline" size={23} color={colors.primary} /><View style={{ marginLeft: 12, flex: 1 }}><Text style={{ color: colors.foreground, fontWeight: '700' }}>Privacy & permissions</Text><Text style={{ color: colors.mutedForeground, marginTop: 4 }}>Review how Dilly Do uses your data</Text></View><Ionicons name="chevron-forward" size={19} color={colors.mutedForeground} /></View></Card>
    </Screen>
    <ActivityOnboarding
      visible={activityChooserOpen}
      mode="edit"
      initialSelected={chosenActivityIds}
      onClose={() => setActivityChooserOpen(false)}
      onSave={ids => {
        updateActivityChoices(ids);
        setActivityChooserOpen(false);
      }}
    />
  </>;
}

function MenuCard({ icon, title, detail, onPress, accent = false }: { icon: keyof typeof Ionicons.glyphMap; title: string; detail: string; onPress: () => void; accent?: boolean }) {
  const colors = useColors();
  return <Card onPress={onPress} style={accent ? { backgroundColor: colors.secondary, borderColor: colors.primary } : undefined}>
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      <View style={[local.choiceIcon, { backgroundColor: accent ? colors.accent : colors.secondary }]}><Ionicons name={icon} size={23} color={colors.primary} /></View>
      <View style={{ marginLeft: 12, flex: 1 }}>
        <Text style={{ color: colors.foreground, fontWeight: '800', fontSize: 16 }}>{title}</Text>
        <Text style={{ color: colors.mutedForeground, marginTop: 4, lineHeight: 18 }}>{detail}</Text>
      </View>
      <Ionicons name="chevron-forward" size={19} color={colors.mutedForeground} />
    </View>
  </Card>;
}

function Stat({ icon, label, value }: { icon: keyof typeof Ionicons.glyphMap; label: string; value: string }) {
  const colors = useColors();
  return <View style={local.stat}><Ionicons name={icon} size={20} color={colors.primary} /><Text style={{ color: colors.mutedForeground, flex: 1, marginLeft: 10 }}>{label}</Text><Text style={{ color: colors.foreground, fontSize: 17, fontWeight: '800' }}>{value}</Text></View>;
}

function SwatchRow({ label, values, selected, onSelect }: { label: string; values: readonly string[]; selected: string; onSelect: (value: string) => void }) {
  const colors = useColors();
  return <View style={local.swatchSection}><Text style={{ color: colors.mutedForeground, fontSize: 12, fontWeight: '800' }}>{label}</Text><View style={local.swatchRow}>{values.map(value => <Pressable accessibilityLabel={`${label} ${value}`} key={value} onPress={() => onSelect(value)} style={[local.swatch, { backgroundColor: value, borderColor: selected === value ? colors.foreground : colors.border }]}>{selected === value ? <Ionicons name="checkmark" size={15} color={colors.foreground} /> : null}</Pressable>)}</View></View>;
}

const local = StyleSheet.create({
  avatar: { width: 54, height: 54, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  choiceIcon: { width: 45, height: 45, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  heading: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 21, fontWeight: '700', marginTop: 7, marginBottom: 7 },
  themeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  themeCard: { width: '48%', padding: 10, borderWidth: 1.5, borderRadius: 17, marginBottom: 2 },
  preview: { borderWidth: 1, borderRadius: 12, padding: 8 },
  previewTop: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  previewDot: { width: 9, height: 9, borderRadius: 5 },
  previewCard: { borderWidth: 1, borderRadius: 8, padding: 8, marginTop: 7 },
  previewProgress: { height: 4, borderRadius: 4, marginTop: 8, overflow: 'hidden' },
  previewProgressFill: { height: 4, width: '65%', borderRadius: 4 },
  previewButton: { height: 9, width: '48%', borderRadius: 5, marginTop: 8 },
  themeNameRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 9 },
  stat: { flexDirection: 'row', alignItems: 'center', paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: '#eaded8' },
  swatchSection: { marginBottom: 11 },
  swatchRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 9, marginTop: 7 },
  swatch: { width: 38, height: 38, borderRadius: 19, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  customButton: { minHeight: 47, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
});
