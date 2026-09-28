import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Alert, Image, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useColors } from '@/hooks/useColors';
import { useDillyDo } from '@/context/DillyDoContext';
import { Card, Field, Header, Screen } from '@/components/ui';
import { ActivityOnboarding } from '@/components/ActivityOnboarding';
import { useAuth, useUser } from '@clerk/expo';
import { PatternFill, PatternKind } from '@/components/PatternFill';
import { useDillyDoTheme } from '@/context/DillyDoContext';
import { moreHubDefault, readableForeground } from '@/constants/colors';

function useHubPalette() {
  const colors = useColors();
  const { theme } = useDillyDoTheme();
  const useStartingLook = theme === 'auto' || theme === 'classic';
  return {
    primary: useStartingLook ? moreHubDefault.primary : colors.primary,
    soft: useStartingLook ? moreHubDefault.soft : colors.secondary,
    cream: useStartingLook ? moreHubDefault.cream : colors.card,
  };
}

export default function Profile() {
  const colors = useColors();
  const hub = useHubPalette();
  const { displayName, setDisplayName, projects, importantProjects, longTermProjects, bucket, savedHobbies, tasks, chosenActivityIds, updateActivityChoices } = useDillyDo();
  const [activityChooserOpen, setActivityChooserOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  return <>
    <Screen wallpaperOverride="stripes">
      <Header eyebrow="YOUR LITTLE UNIVERSE" title="Dilly Do Hub" />
      <View style={[local.welcome, { backgroundColor: hub.soft, borderColor: colors.border }]}>
        <PatternFill kind="stripes" base={hub.soft} colour={hub.cream} style={StyleSheet.absoluteFill} />
        <View style={local.welcomeCopy}>
          <Text style={[local.welcomeEyebrow, { color: hub.primary }]}>YOUR DILLY DO HUB</Text>
          <Text style={[local.welcomeTitle, { color: colors.foreground }]}>A place for all your little things.</Text>
          <Text style={{ color: colors.foreground, fontSize: 13, lineHeight: 20 }}>Projects, memories and creative ideas — all together.</Text>
        </View>
        <Image source={require('../../assets/images/icon.png')} accessibilityLabel="Dilly Do logo" style={local.welcomeLogo} />
      </View>
      <SectionTitle title="Your everyday" detail="The things you return to" />
      <HubCard icon="person-circle-outline" title="Profile" detail="Your name, account, preferences & progress" tone="pro" wide onPress={() => setProfileOpen(open => !open)} expanded={profileOpen} />
      <View style={{ height: 9 }} />
      <View style={local.hubGrid}>
        <HubCard icon="add-circle-outline" title="Create" detail="Make a task, project or new idea" tone="sage" pattern="stripes" onPress={() => router.push('/(hub)/create' as never)} />
        <HubCard icon="book-outline" title="Journal" detail="Write a little about your day" tone="pink" onPress={() => router.push('/(hub)/journal' as never)} />
        <HubCard icon="albums-outline" title="Scrapbook" detail="Photos & memories from what you tried" tone="cream" pattern="stripes" onPress={() => router.push('/scrapbook' as never)} />
        <HubCard icon="compass-outline" title="My hobbies & activities" detail="Find favourites and things to try" tone="sage" onPress={() => router.push('/(tabs)/discover' as never)} />
      </View>
      {profileOpen ? <View style={local.profileDetails}>
        <Text style={[local.heading, { color: colors.foreground }]}>Your profile</Text>
        <Card style={{ backgroundColor: colors.accent, borderColor: colors.accent }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}><View style={[local.avatar, { backgroundColor: colors.card }]}><Text style={{ color: colors.primary, fontSize: 22, fontWeight: '800' }}>{displayName[0]?.toUpperCase()}</Text></View><View style={{ marginLeft: 13 }}><Text style={{ color: colors.foreground, fontSize: 19, fontWeight: '700' }}>Hi, {displayName}</Text><Text style={{ color: colors.foreground, marginTop: 3 }}>Your planner, your pace.</Text></View></View>
          <Field value={displayName} onChangeText={setDisplayName} placeholder="Your name" />
        </Card>
        <Card onPress={() => setActivityChooserOpen(true)}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={[local.choiceIcon, { backgroundColor: colors.secondary }]}><Ionicons name="sparkles-outline" size={23} color={colors.primary} /></View>
            <View style={{ marginLeft: 12, flex: 1 }}><Text style={{ color: colors.foreground, fontWeight: '800', fontSize: 16 }}>My activity choices</Text><Text style={{ color: colors.mutedForeground, marginTop: 4 }}>{chosenActivityIds.length ? `${chosenActivityIds.length} selected · Update your suggestions` : 'Choose interests to shape your suggestions'}</Text></View>
            <Ionicons name="chevron-forward" size={19} color={colors.mutedForeground} />
          </View>
        </Card>
        <AccountControls />
        <Text style={[local.heading, { color: colors.foreground }]}>Your Dilly Do</Text>
        <Card><Stat icon="checkmark-circle-outline" label="Tasks saved" value={String(tasks.length)} /><Stat icon="folder-open-outline" label="Projects" value={String(projects.length)} /><Stat icon="star-outline" label="Important Projects" value={String(importantProjects.length)} /><Stat icon="heart-outline" label="Saved hobbies" value={String(savedHobbies.length)} /><Stat icon="trophy-outline" label="Bucket list" value={String(bucket.length)} /></Card>
        <Card onPress={() => Alert.alert('Privacy', 'Your planner data stays on this device. When you sign in, scrapbook entries are synced privately to your account. An AI request is sent to the Dilly Do service only when you choose Refine with AI.')}><View style={{ flexDirection: 'row', alignItems: 'center' }}><Ionicons name="shield-checkmark-outline" size={23} color={colors.primary} /><View style={{ marginLeft: 12, flex: 1 }}><Text style={{ color: colors.foreground, fontWeight: '700' }}>Privacy & permissions</Text><Text style={{ color: colors.mutedForeground, marginTop: 4 }}>Review how Dilly Do uses your data</Text></View><Ionicons name="chevron-forward" size={19} color={colors.mutedForeground} /></View></Card>
      </View> : null}
      <SectionTitle title="Explore & grow" detail="Ideas worth keeping close" />
      <HubCard icon="briefcase-outline" title="Long-term projects" detail={`${longTermProjects.filter(project => !project.archived).length} active · Grow a big idea`} tone="cream" wide onPress={() => router.push('/long-term-projects' as never)} />
      <View style={{ height: 9 }} />
      <View style={local.hubGrid}>
        <HubCard icon="star-outline" title="Important projects" detail={`${importantProjects.length} saved · Keep priorities close`} tone="pink" onPress={() => router.push('/important-projects' as never)} />
        <HubCard icon="sunny-outline" title="Morning & focus" detail="Routines, reminders & quiet time" tone="cream" pattern="stripes" onPress={() => router.push('/focus' as never)} />
      </View>
      <SectionTitle title="Make it yours" detail="A look that feels like you" />
      <HubCard icon="color-palette-outline" title="Design your space" detail="Explore colour pairs & vertical stripes" tone="sage" pattern="stripes" wide onPress={() => router.push('/themes' as never)} />
      <View style={{ height: 9 }} />
      <HubCard icon="sparkles-outline" title="Dilly Do Pro" detail="Explore premium colour collections" tone="pro" wide onPress={() => router.push('/pro-pack' as never)} />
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

function SectionTitle({ title, detail }: { title: string; detail: string }) {
  const colors = useColors();
  return <View style={local.sectionTitle}><Text style={[local.sectionHeading, { color: colors.foreground }]}>{title}</Text><Text style={{ color: colors.mutedForeground, fontSize: 12 }}>{detail}</Text></View>;
}

function HubCard({ icon, title, detail, tone, pattern = 'solid', wide = false, expanded, onPress }: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  detail: string;
  tone: 'sage' | 'pink' | 'lavender' | 'cream' | 'pro';
  pattern?: PatternKind;
  wide?: boolean;
  expanded?: boolean;
  onPress: () => void;
}) {
  const colors = useColors();
  const hub = useHubPalette();
  const base = tone === 'pro' ? hub.primary : tone === 'cream' ? hub.cream : hub.soft;
  const ink = tone === 'pro' ? readableForeground(hub.primary) : colors.foreground;
  return <Pressable
    accessibilityRole="button"
    accessibilityLabel={`${title}. ${detail}`}
    accessibilityState={expanded === undefined ? undefined : { expanded }}
    onPress={onPress}
    style={({ pressed }) => [local.hubCard, wide ? local.wideCard : local.halfCard, { backgroundColor: base, borderColor: colors.border, opacity: pressed ? .86 : 1 }]}
  >
    {pattern !== 'solid' ? <PatternFill kind={pattern} base={hub.soft} colour={hub.primary} style={StyleSheet.absoluteFill} /> : null}
    <View style={[local.cardIcon, { backgroundColor: hub.cream }]}>
      <Ionicons name={icon} size={23} color={hub.primary} />
    </View>
    <View style={[local.cardCopy, { backgroundColor: pattern === 'solid' ? 'transparent' : hub.cream }]}>
      <Text style={[local.cardTitle, { color: tone === 'pro' && pattern === 'solid' ? ink : colors.foreground }]}>{title}</Text>
      <Text style={[local.cardDetail, { color: tone === 'pro' && pattern === 'solid' ? ink : colors.foreground }]}>{detail}</Text>
      <Ionicons name={expanded ? 'chevron-up' : 'arrow-forward'} size={17} color={tone === 'pro' ? ink : hub.primary} style={{ marginTop: 9 }} />
    </View>
  </Pressable>;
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
  welcome: { borderRadius: 24, borderWidth: 1, minHeight: 164, marginBottom: 26, overflow: 'hidden', padding: 17, flexDirection: 'row', alignItems: 'center' },
  welcomeCopy: { flex: 1, zIndex: 1, paddingRight: 6 },
  welcomeEyebrow: { fontFamily: 'Inter_700Bold', fontSize: 10, letterSpacing: 1.3, marginBottom: 5 },
  welcomeTitle: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 24, lineHeight: 28, marginBottom: 7 },
  welcomeLogo: { width: 92, height: 92, borderRadius: 19, marginLeft: 8 },
  sectionTitle: { marginBottom: 13, marginTop: 7 },
  sectionHeading: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 23, lineHeight: 29 },
  hubGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 22 },
  hubCard: { borderWidth: 1, borderRadius: 21, overflow: 'hidden', padding: 12, minHeight: 178, justifyContent: 'space-between' },
  halfCard: { width: '48.4%' },
  wideCard: { width: '100%', minHeight: 132, flexDirection: 'row', alignItems: 'center', gap: 15 },
  cardIcon: { width: 42, height: 42, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  cardCopy: { borderRadius: 12, padding: 7, marginHorizontal: -7, marginBottom: -7, flex: 1, justifyContent: 'flex-end' },
  cardTitle: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 17, lineHeight: 21 },
  cardDetail: { fontFamily: 'Inter_400Regular', fontSize: 11.5, lineHeight: 16, marginTop: 4 },
  profileDetails: { marginBottom: 18 },
  avatar: { width: 54, height: 54, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  choiceIcon: { width: 45, height: 45, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  heading: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 21, fontWeight: '700', marginTop: 7, marginBottom: 7 },
  stat: { flexDirection: 'row', alignItems: 'center', paddingVertical: 11 },
});
