import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { useColors } from '@/hooks/useColors';
import { useDillyDo } from '@/context/DillyDoContext';
import { getAutoSeason, seasonLabels, seasonalPalettes, SeasonName } from '@/constants/colors';
import { BubbleButton, Card, Field, Header, Screen } from '@/components/ui';
import { ActivityOnboarding } from '@/components/ActivityOnboarding';

const themeOptions: SeasonName[] = ['auto', 'spring', 'summer', 'fall', 'winter', 'easter', 'christmas', 'classic'];

export default function Profile() {
  const colors = useColors();
  const { displayName, setDisplayName, theme, setTheme, projects, bucket, savedHobbies, tasks, chosenActivityIds, updateActivityChoices } = useDillyDo();
  const [activityChooserOpen, setActivityChooserOpen] = useState(false);
  const selectedTheme = themeOptions.includes(theme as SeasonName) ? theme as SeasonName : 'classic';
  return <>
    <Screen>
      <Header eyebrow="YOUR SPACE" title="Make Dilly Do yours." />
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
      <Text style={[local.heading, { color: colors.foreground }]}>Seasonal themes</Text>
      <Text style={{ color: colors.mutedForeground, lineHeight: 20, marginBottom: 13 }}>Change the atmosphere without changing how Dilly Do works. Auto follows the time of year.</Text>
      <View style={local.themeGrid}>{themeOptions.map(id => {
        const palette = id === 'auto' ? seasonalPalettes.summer : id === 'classic' ? seasonalPalettes.spring : seasonalPalettes[id];
        return <BubbleButton key={id} onPress={() => setTheme(id)} style={[local.themeCard, { backgroundColor: colors.card, borderColor: selectedTheme === id ? colors.primary : colors.border }]}><View style={[local.preview, { backgroundColor: palette.background, borderColor: palette.border }]}><View style={local.previewTop}><View style={[local.previewDot, { backgroundColor: palette.primary }]} /><Text style={{ color: palette.foreground, fontSize: 9, fontWeight: '800' }}>TODAY</Text><Ionicons name={(id === 'auto' ? 'sparkles-outline' : id === 'classic' ? 'heart-outline' : id === 'easter' ? 'ellipse-outline' : id === 'christmas' ? 'star-outline' : id === 'summer' ? 'sunny-outline' : id === 'winter' ? 'snow-outline' : id === 'fall' ? 'leaf-outline' : 'flower-outline') as keyof typeof Ionicons.glyphMap} size={13} color={palette.primary} /></View><View style={[local.previewCard, { backgroundColor: palette.card, borderColor: palette.border }]}><Text style={{ color: palette.foreground, fontSize: 10, fontWeight: '800' }}>A little plan</Text><View style={[local.previewProgress, { backgroundColor: palette.secondary }]}><View style={[local.previewProgressFill, { backgroundColor: palette.primary }]} /></View><View style={[local.previewButton, { backgroundColor: palette.primary }]} /></View></View><View style={local.themeNameRow}><Text style={{ color: colors.foreground, fontWeight: '800' }}>{seasonLabels[id]}</Text>{selectedTheme === id && <Ionicons name="checkmark-circle" size={16} color={colors.primary} />}</View><Text style={{ color: colors.mutedForeground, fontSize: 11, marginTop: 4 }}>{id === 'auto' ? `Currently ${getAutoSeason()}` : id === 'classic' ? 'The original Dilly Do palette' : `${seasonLabels[id]} atmosphere`}</Text></BubbleButton>;
      })}</View>
      <Text style={[local.heading, { color: colors.foreground }]}>Your Dilly Do</Text>
      <Card><Stat icon="checkmark-circle-outline" label="Tasks saved" value={String(tasks.length)} /><Stat icon="folder-open-outline" label="Projects" value={String(projects.length)} /><Stat icon="heart-outline" label="Saved hobbies" value={String(savedHobbies.length)} /><Stat icon="trophy-outline" label="Bucket list" value={String(bucket.length)} /></Card>
      <Card onPress={() => Alert.alert('Privacy', 'Your tasks, journal, saved hobbies, and themes are stored locally on this device. An AI request is sent only when you choose Refine with AI.') }><View style={{ flexDirection: 'row', alignItems: 'center' }}><Ionicons name="shield-checkmark-outline" size={23} color={colors.primary} /><View style={{ marginLeft: 12, flex: 1 }}><Text style={{ color: colors.foreground, fontWeight: '700' }}>Privacy & permissions</Text><Text style={{ color: colors.mutedForeground, marginTop: 4 }}>Review how Dilly Do uses your data</Text></View><Ionicons name="chevron-forward" size={19} color={colors.mutedForeground} /></View></Card>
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

function Stat({ icon, label, value }: { icon: keyof typeof Ionicons.glyphMap; label: string; value: string }) {
  const colors = useColors();
  return <View style={local.stat}><Ionicons name={icon} size={20} color={colors.primary} /><Text style={{ color: colors.mutedForeground, flex: 1, marginLeft: 10 }}>{label}</Text><Text style={{ color: colors.foreground, fontSize: 17, fontWeight: '800' }}>{value}</Text></View>;
}

const local = StyleSheet.create({
  avatar: { width: 54, height: 54, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  choiceIcon: { width: 45, height: 45, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  heading: { fontSize: 21, fontWeight: '700', marginTop: 7, marginBottom: 7 },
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
});