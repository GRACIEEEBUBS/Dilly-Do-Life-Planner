import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useColors } from '@/hooks/useColors';
import { useDillyDo } from '@/context/DillyDoContext';
import { Card, Field, Header, Screen } from '@/components/ui';
import { ActivityOnboarding } from '@/components/ActivityOnboarding';

export default function Profile() {
  const colors = useColors();
  const { displayName, setDisplayName, projects, importantProjects, longTermProjects, bucket, savedHobbies, tasks, chosenActivityIds, updateActivityChoices } = useDillyDo();
  const [activityChooserOpen, setActivityChooserOpen] = useState(false);
  return <>
    <Screen>
      <Header eyebrow="SETTINGS & MORE" title="Your space." />
      <Text style={[local.heading, { color: colors.foreground, marginTop: 0 }]}>Keep the useful things close</Text>
      <Text style={{ color: colors.mutedForeground, lineHeight: 20, marginBottom: 12 }}>Your daily planner stays simple. These spaces are here when you want to go a little deeper.</Text>
      <MenuCard icon="briefcase-outline" title="Long-term Projects" detail={`${longTermProjects.filter(project => !project.archived).length} active · keep a bigger project moving`} onPress={() => router.push('/long-term-projects' as never)} />
      <MenuCard icon="color-palette-outline" title="Design your space" detail="Choose from 10 free looks and preview 20 warm, vibrant Pro combinations" onPress={() => router.push('/themes' as never)} />
      <MenuCard icon="sparkles-outline" title="Dilly Do Pro" detail="Verified monthly access to the expanded colour collection" onPress={() => router.push('/pro-pack' as never)} accent />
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

const local = StyleSheet.create({
  avatar: { width: 54, height: 54, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  choiceIcon: { width: 45, height: 45, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  heading: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 21, fontWeight: '700', marginTop: 7, marginBottom: 7 },
  stat: { flexDirection: 'row', alignItems: 'center', paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: '#eaded8' },
});
