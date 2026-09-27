import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@clerk/expo';
import { Stack, useRouter } from 'expo-router';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Card, Field, Header, IconButton, Pill, Screen, styles } from '@/components/ui';
import { useDillyDo } from '@/context/DillyDoContext';
import { localDateKey } from '@/data/dateKeys';
import { useColors } from '@/hooks/useColors';
import { fetchScrapbook } from '@/lib/scrapbookApi';
import type { ScrapbookEntry } from '@workspace/api-client-react';

const storageKey = 'dilly-do-weekly-review-v1';
const prompts = [
  'What felt good this week?',
  'What felt hard, and what helped?',
  'What did you learn about yourself?',
  'What would you like to make room for next week?',
];
type Answers = [string, string, string, string];
type SavedReview = { weekStart: string; answers: Answers; savedAt: string };
type ReviewHistory = Record<string, SavedReview>;
const emptyAnswers: Answers = ['', '', '', ''];
const datePattern = /^\d{4}-\d{2}-\d{2}$/;

function dateAtNoon(key: string) {
  return new Date(`${key}T12:00:00`);
}

function weekStartFor(key: string) {
  const date = dateAtNoon(key);
  date.setDate(date.getDate() - ((date.getDay() + 6) % 7));
  return localDateKey(date);
}

function shiftWeek(key: string, amount: number) {
  const date = dateAtNoon(key);
  date.setDate(date.getDate() + amount * 7);
  return localDateKey(date);
}

function validReviewHistory(value: unknown): value is ReviewHistory {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  return Object.entries(value).every(([key, item]) =>
    datePattern.test(key)
    && item !== null
    && typeof item === 'object'
    && (item as SavedReview).weekStart === key
    && Array.isArray((item as SavedReview).answers)
    && (item as SavedReview).answers.length === 4
    && (item as SavedReview).answers.every(answer => typeof answer === 'string')
    && typeof (item as SavedReview).savedAt === 'string',
  );
}

function weekLabel(start: string, end: string) {
  const first = dateAtNoon(start);
  const last = dateAtNoon(end);
  const sameMonth = first.getMonth() === last.getMonth() && first.getFullYear() === last.getFullYear();
  if (sameMonth) return `${first.toLocaleDateString('en-US', { month: 'long' })} ${first.getDate()}–${last.getDate()}, ${first.getFullYear()}`;
  return `${first.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} – ${last.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`;
}

export default function WeeklyReview() {
  if (!process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY) return <WeeklyReviewContent getToken={async () => null} isSignedIn={false} userId={null} sessionId={null} />;
  return <AuthenticatedWeeklyReview />;
}

function AuthenticatedWeeklyReview() {
  const { getToken, isSignedIn, userId, sessionId } = useAuth();
  return <WeeklyReviewContent getToken={getToken} isSignedIn={Boolean(isSignedIn)} userId={userId ?? null} sessionId={sessionId ?? null} />;
}

function WeeklyReviewContent({ getToken, isSignedIn, userId, sessionId }: { getToken: () => Promise<string | null>; isSignedIn: boolean; userId: string | null; sessionId: string | null }) {
  const colors = useColors();
  const router = useRouter();
  const { tasks, projects, longTermProjects, journal, today } = useDillyDo();
  const thisWeek = useMemo(() => weekStartFor(today), [today]);
  const [selectedWeek, setSelectedWeek] = useState(() => weekStartFor(today));
  const [history, setHistory] = useState<ReviewHistory>({});
  const [drafts, setDrafts] = useState<Record<string, Answers>>({});
  const [loading, setLoading] = useState(true);
  const [storageError, setStorageError] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<string | null>(null);
  const [scrapbookEntries, setScrapbookEntries] = useState<ScrapbookEntry[]>([]);
  const [scrapbookOwnerId, setScrapbookOwnerId] = useState<string | null>(null);
  const [scrapbookLoading, setScrapbookLoading] = useState(false);
  const [scrapbookError, setScrapbookError] = useState<string | null>(null);
  const authRef = useRef({ getToken, isSignedIn, userId, sessionId });
  authRef.current = { getToken, isSignedIn, userId, sessionId };

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setStorageError(null);
      try {
        const stored = await AsyncStorage.getItem(storageKey);
        if (!active) return;
        if (stored) {
          const parsed: unknown = JSON.parse(stored);
          if (!validReviewHistory(parsed)) throw new Error('Saved review history is not in a readable format.');
          setHistory(parsed);
          setDrafts(Object.fromEntries(Object.entries(parsed).map(([key, review]) => [key, review.answers])));
        } else {
          setHistory({});
          setDrafts({});
        }
      } catch (error) {
        if (active) setStorageError(error instanceof Error ? error.message : 'Weekly reviews could not be loaded from this device.');
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!isSignedIn || !userId) {
      setScrapbookEntries([]);
      setScrapbookOwnerId(null);
      setScrapbookError(null);
      setScrapbookLoading(false);
      return;
    }
    let active = true;
    const requestUserId = userId;
    const requestGetToken = getToken;
    const isCurrentSession = () => active
      && authRef.current.isSignedIn
      && authRef.current.userId === requestUserId
      && authRef.current.sessionId === sessionId
      && authRef.current.getToken === requestGetToken;
    setScrapbookEntries([]);
    setScrapbookOwnerId(null);
    setScrapbookLoading(true);
    setScrapbookError(null);
    fetchScrapbook(requestGetToken).then(entries => {
      if (isCurrentSession()) {
        setScrapbookEntries(entries);
        setScrapbookOwnerId(requestUserId);
      }
    }).catch(error => {
      if (isCurrentSession()) setScrapbookError(error instanceof Error ? error.message : 'Your scrapbook memories could not be loaded.');
    }).finally(() => {
      if (isCurrentSession()) setScrapbookLoading(false);
    });
    return () => { active = false; };
  }, [getToken, isSignedIn, userId, sessionId]);

  const endOfWeek = shiftWeek(selectedWeek, 1);
  const weekEnd = useMemo(() => {
    const date = dateAtNoon(endOfWeek);
    date.setDate(date.getDate() - 1);
    return localDateKey(date);
  }, [endOfWeek]);
  const inWeek = (key: string) => key >= selectedWeek && key <= weekEnd;
  const completedTasks = useMemo(() => tasks.filter(task => task.completed && inWeek(task.date)), [tasks, selectedWeek, weekEnd]);
  const completedActivities = completedTasks.filter(task => task.sourceType === 'catalog');
  const touchedProjects = useMemo(() => {
    const summaries = [
      ...projects.map(project => {
        const updatedAt = 'updatedAt' in project && typeof project.updatedAt === 'string' && project.updatedAt ? project.updatedAt : project.createdAt || '';
        return { id: project.id, title: project.title, updatedAt };
      }),
      ...longTermProjects.map(project => ({ id: project.id, title: project.title, updatedAt: project.updatedAt || project.createdAt || '' })),
    ];
    const unique = new Map<string, (typeof summaries)[number]>();
    summaries.forEach(project => {
      const previous = unique.get(project.id);
      if (!previous || project.updatedAt > previous.updatedAt) unique.set(project.id, project);
    });
    return [...unique.values()].filter(project => {
      if (!project.updatedAt) return false;
      const date = new Date(project.updatedAt);
      return !Number.isNaN(date.getTime()) && inWeek(localDateKey(date));
    }).sort((a, b) => a.title.localeCompare(b.title));
  }, [projects, longTermProjects, selectedWeek, weekEnd]);
  const weekJournal = useMemo(() => journal.filter(entry => inWeek(entry.date)).sort((a, b) => b.date.localeCompare(a.date)), [journal, selectedWeek, weekEnd]);
  const currentAccountEntries = scrapbookOwnerId === userId && isSignedIn ? scrapbookEntries : [];
  const weekMemories = useMemo(() => currentAccountEntries.filter(entry => inWeek(entry.triedOn)).sort((a, b) => b.triedOn.localeCompare(a.triedOn) || b.createdAt.localeCompare(a.createdAt)), [currentAccountEntries, selectedWeek, weekEnd]);
  const favoriteMemories = useMemo(() => weekMemories.filter(entry => entry.tags.some(tag => tag === 'favorite' || tag === 'scrapbook-reaction:Loved it')), [weekMemories]);
  const answers = drafts[selectedWeek] ?? history[selectedWeek]?.answers ?? emptyAnswers;
  const savedWeeks = useMemo(() => Object.keys(history).sort((a, b) => b.localeCompare(a)), [history]);
  const isCurrentWeek = selectedWeek === thisWeek;
  const setAnswer = (index: number, value: string) => {
    setDrafts(current => {
      const next: Answers = [...(current[selectedWeek] ?? history[selectedWeek]?.answers ?? emptyAnswers)];
      next[index] = value;
      return { ...current, [selectedWeek]: next };
    });
    setSaveStatus(null);
  };

  const saveReview = async () => {
    if (loading || storageError) return;
    const review: SavedReview = { weekStart: selectedWeek, answers: [...answers], savedAt: new Date().toISOString() };
    const updated = { ...history, [selectedWeek]: review };
    try {
      await AsyncStorage.setItem(storageKey, JSON.stringify(updated));
      setHistory(updated);
      setDrafts(current => ({ ...current, [selectedWeek]: review.answers }));
      setStorageError(null);
      setSaveStatus('Your review is saved privately on this device. You can return and edit it any time.');
    } catch (error) {
      setSaveStatus(null);
      setStorageError(error instanceof Error ? `Could not save this review: ${error.message}` : 'Could not save this review to this device.');
    }
  };

  const retryScrapbook = () => {
    if (!isSignedIn || !userId) return;
    const requestUserId = userId;
    const requestSessionId = sessionId;
    const requestGetToken = getToken;
    const isCurrentSession = () => authRef.current.isSignedIn
      && authRef.current.userId === requestUserId
      && authRef.current.sessionId === requestSessionId
      && authRef.current.getToken === requestGetToken;
    setScrapbookLoading(true);
    setScrapbookError(null);
    setScrapbookEntries([]);
    setScrapbookOwnerId(null);
    fetchScrapbook(requestGetToken).then(entries => {
      if (isCurrentSession()) {
        setScrapbookEntries(entries);
        setScrapbookOwnerId(requestUserId);
      }
    }).catch(error => {
      if (isCurrentSession()) setScrapbookError(error instanceof Error ? error.message : 'Your scrapbook memories could not be loaded.');
    }).finally(() => {
      if (isCurrentSession()) setScrapbookLoading(false);
    });
  };

  return <>
    <Stack.Screen options={{ headerShown: false }} />
    <Screen>
      <Header eyebrow="A PRIVATE PAUSE" title="Weekly Review" action="Today" onAction={() => router.replace('/(tabs)' as never)} />
      <Card style={{ backgroundColor: colors.secondary, borderColor: colors.secondary }}>
        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <Text style={[local.weekEyebrow, { color: colors.secondaryForeground }]}>{isCurrentWeek ? 'THIS WEEK' : 'LOOKING BACK'}</Text>
            <Text style={[local.weekTitle, { color: colors.foreground }]}>{weekLabel(selectedWeek, weekEnd)}</Text>
          </View>
          <Pill active={Boolean(history[selectedWeek])}>{history[selectedWeek] ? 'Saved' : 'Optional'}</Pill>
        </View>
        <View style={local.weekNav}>
          <Pressable accessibilityRole="button" accessibilityLabel="Previous week" onPress={() => { setSelectedWeek(shiftWeek(selectedWeek, -1)); setSaveStatus(null); }} style={[local.navButton, { borderColor: colors.border }]}><Ionicons name="chevron-back" size={18} color={colors.primary} /><Text style={{ color: colors.primary, fontWeight: '800' }}>Previous</Text></Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Next week" disabled={isCurrentWeek} onPress={() => { setSelectedWeek(shiftWeek(selectedWeek, 1)); setSaveStatus(null); }} style={[local.navButton, { borderColor: colors.border, opacity: isCurrentWeek ? 0.4 : 1 }]}><Text style={{ color: colors.primary, fontWeight: '800' }}>Next</Text><Ionicons name="chevron-forward" size={18} color={colors.primary} /></Pressable>
        </View>
      </Card>

      {loading ? <Card><Text style={{ color: colors.mutedForeground }}>Opening your private review history…</Text></Card> : null}
      {storageError ? <Card style={{ borderColor: colors.destructive }}><Text style={{ color: colors.destructive, fontWeight: '800' }}>Weekly review storage issue</Text><Text style={{ color: colors.mutedForeground, lineHeight: 20, marginTop: 5 }}>{storageError}</Text><Pressable onPress={() => { setStorageError(null); setLoading(true); void (async () => { try { const stored = await AsyncStorage.getItem(storageKey); if (stored) { const parsed: unknown = JSON.parse(stored); if (!validReviewHistory(parsed)) throw new Error('Saved review history is not in a readable format.'); setHistory(parsed); setDrafts(Object.fromEntries(Object.entries(parsed).map(([key, review]) => [key, review.answers]))); } setStorageError(null); } catch (error) { setStorageError(error instanceof Error ? error.message : 'Weekly review history could not be loaded.'); } finally { setLoading(false); } })(); }} style={[local.retryButton, { borderColor: colors.primary }]}><Text style={{ color: colors.primary, fontWeight: '800' }}>Try again</Text></Pressable></Card> : null}

      <Text style={[local.sectionTitle, { color: colors.foreground }]}>Your week, from your saved data</Text>
      <View style={local.metrics}>
        <MetricCard label="Tasks completed" value={completedTasks.length} icon="checkmark-circle-outline" colors={colors} />
        <MetricCard label="Activities tried" value={completedActivities.length} icon="sparkles-outline" colors={colors} detail={completedActivities.length ? 'Discover activities marked complete' : 'Completed Discover plans appear here'} />
        <MetricCard label="Projects worked on" value={touchedProjects.length} icon="folder-open-outline" colors={colors} detail="Update dates, or creation dates for older projects" />
        <MetricCard label="Journal entries" value={weekJournal.length} icon="book-outline" colors={colors} />
        {isSignedIn ? <MetricCard label="Scrapbook memories" value={weekMemories.length} icon="albums-outline" colors={colors} detail="Account-synced entries by tried date" /> : null}
        {isSignedIn ? <MetricCard label="Favorites · Loved it" value={favoriteMemories.length} icon="heart-outline" colors={colors} detail="Uses saved scrapbook reactions" /> : null}
      </View>
      {isSignedIn ? <Card>
        <View style={styles.row}><View style={{ flex: 1 }}><Text style={[local.cardTitle, { color: colors.foreground }]}>Scrapbook memories</Text><Text style={{ color: colors.mutedForeground, marginTop: 4 }}>Private account memories recorded for this review week.</Text></View><Pressable onPress={() => router.push('/scrapbook' as never)}><Text style={{ color: colors.primary, fontWeight: '800' }}>Open</Text></Pressable></View>
        {scrapbookLoading ? <Text style={{ color: colors.mutedForeground, marginTop: 10 }}>Loading account memories…</Text>
          : scrapbookError ? <><Text style={{ color: colors.destructive, lineHeight: 20, marginTop: 10 }}>{scrapbookError} Your local review and reflections remain available.</Text><Pressable onPress={retryScrapbook} style={[local.retryButton, { borderColor: colors.primary }]}><Text style={{ color: colors.primary, fontWeight: '800' }}>Retry scrapbook sync</Text></Pressable></>
            : weekMemories.length ? weekMemories.map(entry => <View key={entry.id} style={local.journalRow}><View style={styles.row}><Text style={{ color: colors.primary, fontSize: 12, fontWeight: '800', flex: 1 }}>{entry.triedOn}</Text>{entry.tags.some(tag => tag === 'favorite' || tag === 'scrapbook-reaction:Loved it') ? <Pill active>Favorite</Pill> : null}</View><Text style={{ color: colors.foreground, fontWeight: '800', marginTop: 4 }}>{entry.title}</Text><Text style={{ color: colors.mutedForeground, marginTop: 3 }}>{entry.category}</Text></View>)
              : <Text style={{ color: colors.mutedForeground, marginTop: 10 }}>No account scrapbook entries for this week yet.</Text>}
      </Card> : <Card style={{ backgroundColor: colors.secondary, borderColor: colors.secondary }}><View style={styles.row}><View style={{ flex: 1 }}><Text style={{ color: colors.foreground, fontWeight: '800' }}>Sync tried memories with your account</Text><Text style={{ color: colors.mutedForeground, lineHeight: 19, marginTop: 4 }}>Sign in to include private scrapbook memories here. Your local tasks and reflections remain available.</Text></View><Ionicons name="lock-closed-outline" size={22} color={colors.primary} /></View><Pressable onPress={() => router.push('/scrapbook' as never)} style={{ alignSelf: 'flex-start', marginTop: 10 }}><Text style={{ color: colors.primary, fontWeight: '800' }}>Sign in to sync</Text></Pressable></Card>}
      <Card>
        <Text style={[local.cardTitle, { color: colors.foreground }]}>Completed tasks</Text>
        {completedTasks.length ? completedTasks.map(task => <View key={task.id} style={local.dataRow}><Ionicons name="checkmark-circle" size={18} color={colors.primary} /><Text style={{ color: colors.foreground, marginLeft: 9, flex: 1 }}>{task.title}</Text><Text style={{ color: colors.mutedForeground, fontSize: 11 }}>{task.date}</Text></View>) : <Text style={{ color: colors.mutedForeground, marginTop: 8 }}>No completed tasks recorded for this week yet.</Text>}
      </Card>
      <Card>
        <Text style={[local.cardTitle, { color: colors.foreground }]}>Projects worked on</Text>
        {touchedProjects.length ? touchedProjects.map(project => <View key={project.id} style={local.dataRow}><Ionicons name="folder-open-outline" size={18} color={colors.primary} /><Text style={{ color: colors.foreground, marginLeft: 9, flex: 1 }}>{project.title}</Text><Text style={{ color: colors.mutedForeground, fontSize: 11 }}>{localDateKey(new Date(project.updatedAt))}</Text></View>) : <Text style={{ color: colors.mutedForeground, marginTop: 8 }}>No project update or legacy creation dates fall in this week.</Text>}
      </Card>
      <Card>
        <Text style={[local.cardTitle, { color: colors.foreground }]}>Journal entries</Text>
        {weekJournal.length ? weekJournal.map(entry => <View key={entry.id} style={local.journalRow}><Text style={{ color: colors.primary, fontSize: 12, fontWeight: '800' }}>{entry.date}</Text><Text style={{ color: colors.foreground, fontWeight: '700', marginTop: 3 }}>{entry.title}</Text><Text numberOfLines={2} style={{ color: colors.mutedForeground, lineHeight: 18, marginTop: 3 }}>{entry.body}</Text></View>) : <Text style={{ color: colors.mutedForeground, marginTop: 8 }}>No journal entries recorded for this week.</Text>}
      </Card>

      <Text style={[local.sectionTitle, { color: colors.foreground, marginTop: 9 }]}>Four optional reflections</Text>
      <Text style={{ color: colors.mutedForeground, lineHeight: 20, marginBottom: 12 }}>Your answers stay in this device’s private storage. Save any combination, then revisit past weeks to edit them.</Text>
      {prompts.map((prompt, index) => <View key={prompt}><Text style={[local.prompt, { color: colors.foreground }]}>{prompt}</Text><Field value={answers[index]} onChangeText={value => setAnswer(index, value)} placeholder="Write as much or as little as you like..." multiline /></View>)}
      <Pressable disabled={loading || Boolean(storageError)} onPress={() => { void saveReview(); }} style={[local.saveButton, { backgroundColor: colors.primary, opacity: loading || storageError ? 0.45 : 1 }]}><Ionicons name="lock-closed-outline" size={17} color={colors.primaryForeground} /><Text style={{ color: colors.primaryForeground, fontWeight: '900', marginLeft: 8 }}>{history[selectedWeek] ? 'Save changes' : 'Save this review'}</Text></Pressable>
      {saveStatus ? <Text accessibilityLiveRegion="polite" style={{ color: colors.primary, lineHeight: 19, marginTop: 10 }}>{saveStatus}</Text> : null}

      <View style={local.historyHeading}><Text style={[local.sectionTitle, { color: colors.foreground, marginBottom: 0 }]}>Review history</Text><Pill>{savedWeeks.length}</Pill></View>
      {savedWeeks.length === 0 ? <Card><Text style={{ color: colors.mutedForeground }}>Saved weeks will stay here so you can revisit and edit them later. Reviews cannot be deleted from this page.</Text></Card> : savedWeeks.map(key => {
        const end = shiftWeek(key, 1);
        const lastDay = dateAtNoon(end);
        lastDay.setDate(lastDay.getDate() - 1);
        return <Card key={key} onPress={() => { setSelectedWeek(key); setSaveStatus(null); }} style={key === selectedWeek ? { borderColor: colors.primary } : undefined}><View style={styles.row}><View style={{ flex: 1 }}><Text style={{ color: colors.foreground, fontWeight: '800' }}>{weekLabel(key, localDateKey(lastDay))}</Text><Text style={{ color: colors.mutedForeground, fontSize: 12, marginTop: 4 }}>Saved {dateAtNoon(localDateKey(new Date(history[key].savedAt))).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} · tap to edit</Text></View><Ionicons name="chevron-forward" size={20} color={colors.primary} /></View></Card>;
      })}
      {history[selectedWeek] && !isCurrentWeek ? <Text style={{ color: colors.mutedForeground, fontSize: 12, textAlign: 'center', marginTop: 1 }}>Past reviews stay editable; there is no delete action.</Text> : null}
    </Screen>
  </>;
}

function MetricCard({ label, value, icon, colors, detail }: { label: string; value: number; icon: keyof typeof Ionicons.glyphMap; colors: ReturnType<typeof useColors>; detail?: string }) {
  return <Card style={local.metricCard}><View style={styles.row}><Ionicons name={icon} size={19} color={colors.primary} /><Text style={[local.metricValue, { color: colors.foreground }]}>{value}</Text></View><Text style={[local.metricLabel, { color: colors.mutedForeground }]}>{label}</Text>{detail ? <Text style={{ color: colors.mutedForeground, fontSize: 10, lineHeight: 14, marginTop: 4 }}>{detail}</Text> : null}</Card>;
}

const local = StyleSheet.create({
  weekEyebrow: { fontSize: 11, fontWeight: '900', letterSpacing: 1.2 },
  weekTitle: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 18, fontWeight: '800', marginTop: 5 },
  weekNav: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 15 },
  navButton: { minHeight: 40, paddingHorizontal: 11, borderWidth: 1, borderRadius: 13, flexDirection: 'row', alignItems: 'center', gap: 5 },
  sectionTitle: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 21, fontWeight: '800', marginBottom: 11 },
  metrics: { flexDirection: 'row', flexWrap: 'wrap', gap: 9, marginBottom: 3 },
  metricCard: { width: '48%', minHeight: 107, marginBottom: 0, padding: 13 },
  metricValue: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 22, fontWeight: '900', marginLeft: 8 },
  metricLabel: { fontSize: 12, fontWeight: '800', marginTop: 7 },
  cardTitle: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 17, fontWeight: '800' },
  dataRow: { flexDirection: 'row', alignItems: 'center', marginTop: 12 },
  journalRow: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: '#eaded8', paddingTop: 11, marginTop: 11 },
  prompt: { fontSize: 15, fontWeight: '800', marginBottom: 7 },
  saveButton: { minHeight: 49, borderRadius: 15, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 2 },
  historyHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 25, marginBottom: 12 },
  retryButton: { alignSelf: 'flex-start', minHeight: 40, borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center', marginTop: 11 },
});