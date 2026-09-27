import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Alert, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useColors } from '@/hooks/useColors';
import { useDillyDo } from '@/context/DillyDoContext';
import { Card, Field, Header, Screen } from '@/components/ui';
import { ActivityOnboarding } from '@/components/ActivityOnboarding';
import { useAuth, useUser } from '@clerk/expo';

export default function Profile() {
  const colors = useColors();
  const { displayName, setDisplayName, projects, importantProjects, longTermProjects, bucket, savedHobbies, tasks, chosenActivityIds, updateActivityChoices } = useDillyDo();
  const [activityChooserOpen, setActivityChooserOpen] = useState(false);
  return <>
    <Screen>
      <Header eyebrow="MORE TO EXPLORE" title="Your space." />
      <Text style={[local.intro, { color: colors.mutedForeground }]}>A little room for the things that matter beyond today. Pick a place to begin.</Text>
      <View style={local.destinations}>
        <DestinationButton
          kind="projects"
          icon="briefcase-outline"
          title="Long-term Projects"
          detail="Give the bigger ideas room to grow."
          meta={`${longTermProjects.filter(project => !project.archived).length} active`}
          onPress={() => router.push('/long-term-projects' as never)}
        />
        <DestinationButton
          kind="design"
          icon="color-palette-outline"
          title="Design your space"
          detail="Find a look that feels like you. Explore free themes and Pro colours."
          onPress={() => router.push('/themes' as never)}
        />
        <DestinationButton
          kind="pro"
          icon="sparkles-outline"
          title="Dilly Do Pro"
          detail="More colour for every season of life."
          meta="EXPLORE PRO"
          onPress={() => router.push('/pro-pack' as never)}
        />
        <DestinationButton
          kind="important"
          icon="star-outline"
          title="Important Projects"
          detail="Keep your most meaningful plans in sight."
          meta={`${importantProjects.length} saved`}
          onPress={() => router.push('/important-projects' as never)}
        />
        <DestinationButton
          kind="focus"
          icon="sunny-outline"
          title="Morning & Focus"
          detail="Settle into routines, reminders, and a quiet timer."
          onPress={() => router.push('/focus' as never)}
        />
      </View>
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
      <AccountControls />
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

type DestinationKind = 'projects' | 'design' | 'pro' | 'important' | 'focus';

function DestinationButton({ kind, icon, title, detail, meta, onPress }: {
  kind: DestinationKind;
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  detail: string;
  meta?: string;
  onPress: () => void;
}) {
  const colors = useColors();
  const isPro = kind === 'pro';
  const ink = isPro ? colors.primaryForeground : colors.foreground;
  const softInk = isPro ? colors.primaryForeground : colors.mutedForeground;
  const surface = kind === 'projects' ? colors.secondary : kind === 'pro' ? colors.primary : kind === 'focus' ? colors.accent : colors.card;
  const border = kind === 'pro' ? colors.primary : kind === 'focus' ? colors.accent : colors.border;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${detail}${meta && kind !== 'pro' ? ` ${meta}.` : ''}`}
      accessibilityHint={`Opens ${title}`}
      onPress={onPress}
      android_ripple={{ color: colors.accent }}
      style={({ pressed }) => [
        local.destination,
        { backgroundColor: surface, borderColor: border, shadowColor: colors.foreground, opacity: pressed ? 0.88 : 1, transform: [{ scale: pressed ? 0.985 : 1 }] },
        kind === 'projects' && local.projectDestination,
        kind === 'pro' && local.proDestination,
      ]}
    >
      {kind === 'projects' ? (
        <>
          <View style={local.destinationTop}>
            <View style={[local.largeIcon, { backgroundColor: colors.card }]}>
              <Ionicons name={icon} size={27} color={colors.primary} />
            </View>
            <Text style={[local.metaPill, { color: colors.secondaryForeground, backgroundColor: colors.card }]}>{meta}</Text>
          </View>
          <Text style={[local.featureTitle, { color: ink }]}>{title}</Text>
          <Text style={[local.destinationDetail, { color: colors.secondaryForeground }]}>{detail}</Text>
          <View style={[local.destinationFoot, { borderTopColor: colors.border }]}>
            <Text style={[local.actionLabel, { color: colors.primary }]}>OPEN YOUR PROJECTS</Text>
            <Ionicons name="arrow-forward" size={19} color={colors.primary} />
          </View>
        </>
      ) : kind === 'design' ? (
        <View style={local.horizontalContent}>
          <View style={[local.designIcon, { backgroundColor: colors.accent }]}>
            <Ionicons name={icon} size={25} color={colors.accentForeground} />
            <View style={local.swatches}>
              <View style={[local.swatch, { backgroundColor: colors.primary }]} />
              <View style={[local.swatch, { backgroundColor: colors.secondaryForeground }]} />
              <View style={[local.swatch, { backgroundColor: colors.card }]} />
            </View>
          </View>
          <View style={local.destinationCopy}>
            <Text style={[local.destinationTitle, { color: ink }]}>{title}</Text>
            <Text style={[local.destinationDetail, { color: softInk }]}>{detail}</Text>
          </View>
          <Ionicons name="arrow-forward" size={20} color={colors.primary} />
        </View>
      ) : kind === 'pro' ? (
        <>
          <View style={local.destinationTop}>
            <View style={[local.proIcon, { backgroundColor: colors.accent }]}>
              <Ionicons name={icon} size={25} color={colors.accentForeground} />
            </View>
            <Ionicons name="arrow-forward" size={22} color={ink} />
          </View>
          <Text style={[local.featureTitle, { color: ink }]}>{title}</Text>
          <Text style={[local.destinationDetail, { color: softInk }]}>{detail}</Text>
          <Text style={[local.proMeta, { color: ink }]}>{meta}</Text>
        </>
      ) : kind === 'important' ? (
        <View style={local.horizontalContent}>
          <View style={[local.roundIcon, { backgroundColor: colors.muted }]}>
            <Ionicons name={icon} size={24} color={colors.primary} />
          </View>
          <View style={local.destinationCopy}>
            <Text style={[local.destinationTitle, { color: ink }]}>{title}</Text>
            <Text style={[local.destinationDetail, { color: softInk }]}>{detail}</Text>
            <Text style={[local.inlineMeta, { color: colors.primary }]}>{meta}  ·  VIEW PRIORITIES</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={colors.primary} />
        </View>
      ) : (
        <View style={local.horizontalContent}>
          <View style={[local.focusIcon, { backgroundColor: colors.card }]}>
            <Ionicons name={icon} size={28} color={colors.primary} />
          </View>
          <View style={local.destinationCopy}>
            <Text style={[local.destinationTitle, { color: ink }]}>{title}</Text>
            <Text style={[local.destinationDetail, { color: colors.accentForeground }]}>{detail}</Text>
          </View>
          <Ionicons name="arrow-forward" size={20} color={colors.accentForeground} />
        </View>
      )}
    </Pressable>
  );
}

function AccountControls() {
  const colors = useColors();
  if (!process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY) {
    return (
      <>
        <Text style={[local.heading, { color: colors.foreground }]}>Private account</Text>
        <Card>
          <Text style={{ color: colors.foreground, fontWeight: '800', fontSize: 16 }}>Sign-in is unavailable right now</Text>
          <Text style={{ color: colors.mutedForeground, lineHeight: 20, marginTop: 7 }}>
            You can keep planning as a guest. Your existing on-device planner data stays on this device; signing in will sync your scrapbook to your account.
          </Text>
        </Card>
      </>
    );
  }
  return <ConfiguredAccountControls />;
}

function ConfiguredAccountControls() {
  const colors = useColors();
  const { isSignedIn, signOut } = useAuth();
  const { user } = useUser();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleSignOut = async () => {
    setBusy(true);
    setError('');
    try {
      await signOut();
    } catch {
      setError('We could not sign you out. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const requestSignOut = () => {
    const title = 'Sign out of your private account?';
    const message = 'Signing out will not delete your data. Your device-local tasks, journal entries, and weekly reviews will remain on this device and accessible to anyone who uses it after you sign out.';
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.confirm(`${title}\n\n${message}`)) void handleSignOut();
      return;
    }
    Alert.alert(title, message, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign out', style: 'destructive', onPress: () => void handleSignOut() },
    ]);
  };

  return (
    <>
      <Text style={[local.heading, { color: colors.foreground }]}>Private account</Text>
      <Card>
        <Text style={{ color: colors.foreground, fontWeight: '800', fontSize: 16 }}>
          {isSignedIn ? user?.primaryEmailAddress?.emailAddress ?? 'You’re signed in' : 'Keep your scrapbook with you'}
        </Text>
        <Text style={{ color: colors.mutedForeground, lineHeight: 20, marginTop: 7, marginBottom: 12 }}>
          Your existing on-device planner data stays on this device. Signing in syncs your scrapbook to your account.
        </Text>
        {isSignedIn ? (
          <MenuCard
            icon="log-out-outline"
            title={busy ? 'Signing out…' : 'Sign out'}
            detail="Your local planner data stays on this device"
            onPress={() => { if (!busy) requestSignOut(); }}
          />
        ) : (
          <MenuCard
            icon="person-circle-outline"
            title="Sign in or create an account"
            detail="Email and password · private account"
            onPress={() => router.push('/sign-in' as never)}
          />
        )}
        {error ? <Text accessibilityRole="alert" style={{ color: colors.destructive }}>{error}</Text> : null}
      </Card>
    </>
  );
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
  intro: { fontFamily: 'Inter_400Regular', fontSize: 15, lineHeight: 23, marginTop: -7, marginBottom: 20, maxWidth: 340 },
  destinations: { gap: 12, marginBottom: 28 },
  destination: { borderWidth: 1, borderRadius: 22, minHeight: 112, paddingHorizontal: 18, paddingVertical: 18, justifyContent: 'center', shadowOpacity: .045, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 1 },
  projectDestination: { minHeight: 204, paddingHorizontal: 20, paddingVertical: 20 },
  proDestination: { minHeight: 172, paddingHorizontal: 20, paddingVertical: 19 },
  destinationTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 12 },
  largeIcon: { width: 52, height: 52, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  metaPill: { overflow: 'hidden', borderRadius: 20, paddingHorizontal: 11, paddingVertical: 7, fontFamily: 'Inter_600SemiBold', fontSize: 12 },
  featureTitle: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 23, lineHeight: 29 },
  destinationDetail: { fontFamily: 'Inter_400Regular', fontSize: 13, lineHeight: 19, marginTop: 5 },
  destinationFoot: { borderTopWidth: 1, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 18, paddingTop: 13 },
  actionLabel: { fontFamily: 'Inter_700Bold', fontSize: 11, letterSpacing: 1.1 },
  horizontalContent: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  destinationCopy: { flex: 1, minWidth: 0 },
  destinationTitle: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 19, lineHeight: 25 },
  designIcon: { width: 68, height: 78, borderRadius: 17, alignItems: 'center', justifyContent: 'center', gap: 7 },
  swatches: { flexDirection: 'row', gap: 3 },
  swatch: { width: 9, height: 9, borderRadius: 5 },
  proIcon: { width: 44, height: 44, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  proMeta: { fontFamily: 'Inter_700Bold', fontSize: 11, letterSpacing: 1.1, marginTop: 15 },
  roundIcon: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  inlineMeta: { fontFamily: 'Inter_700Bold', fontSize: 10, letterSpacing: .65, marginTop: 9 },
  focusIcon: { width: 64, height: 64, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  avatar: { width: 54, height: 54, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  choiceIcon: { width: 45, height: 45, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  heading: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 21, fontWeight: '700', marginTop: 7, marginBottom: 7 },
  stat: { flexDirection: 'row', alignItems: 'center', paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: '#eaded8' },
});
