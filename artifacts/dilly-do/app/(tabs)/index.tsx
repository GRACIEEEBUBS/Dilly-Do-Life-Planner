import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@clerk/expo';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { HomeModal as Modal } from '@/components/HomeExit';
import { useRouter } from 'expo-router';
import { useColors } from '@/hooks/useColors';
import { Activity, Hobby, useDillyDo } from '@/context/DillyDoContext';
import { Card, Field, Header, IconButton, Pill, Screen, styles } from '@/components/ui';
import { useCreateAiPlan } from '@workspace/api-client-react';
import { CrazyDayPicker } from '@/components/CrazyDayPicker';
import { TEMPORARY_FREE_ACCESS } from '@/config/access';
import { getSeasonalContext } from '@/data/seasonalAvailability';
import { localDateKey } from '@/data/dateKeys';
import { createScrapbook, fetchScrapbook } from '@/lib/scrapbookApi';
import type { ScrapbookEntry } from '@workspace/api-client-react';

export default function Home() {
  if (!process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY) return <HomeContent getToken={async () => null} isSignedIn={false} userId={null} sessionId={null} />;
  return <AuthenticatedHome />;
}

function AuthenticatedHome() {
  const { getToken, isSignedIn, userId, sessionId } = useAuth();
  return <HomeContent getToken={getToken} isSignedIn={Boolean(isSignedIn)} userId={userId ?? null} sessionId={sessionId ?? null} />;
}

function HomeContent({ getToken, isSignedIn, userId, sessionId }: { getToken: () => Promise<string | null>; isSignedIn: boolean; userId: string | null; sessionId: string | null }) {
  const colors = useColors(); const router = useRouter(); const { displayName, tasks, projects, longTermProjects, journal, hobbies, activities, today, toggleTask, addTask } = useDillyDo();
  const [showAdd, setShowAdd] = useState(false); const [draft, setDraft] = useState('');
  const [showPlanner, setShowPlanner] = useState(false); const [plannerText, setPlannerText] = useState('');
  const [showCrazyDay, setShowCrazyDay] = useState(false);
  const [scrapbookEntries, setScrapbookEntries] = useState<ScrapbookEntry[]>([]);
  const [scrapbookOwnerId, setScrapbookOwnerId] = useState<string | null>(null);
  const [scrapbookLoading, setScrapbookLoading] = useState(false);
  const [scrapbookError, setScrapbookError] = useState('');
  const [tryingCatalogId, setTryingCatalogId] = useState<string | null>(null);
  const [tryError, setTryError] = useState('');
  const inFlightCatalogIds = useRef(new Set<string>());
  const authRef = useRef({ getToken, isSignedIn, userId, sessionId });
  authRef.current = { getToken, isSignedIn, userId, sessionId };
  const aiPlan = useCreateAiPlan();
  const canQuickAdd = Boolean(draft.trim());
  const canPlan = Boolean(plannerText.trim());
  const todays = useMemo(() => tasks.filter(t => t.date === today), [tasks, today]);
  const completed = todays.filter(t => t.completed).length;
  const openTodays = todays.filter(task => !task.completed);
  const currentProject = useMemo(() => projects.slice().sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))[0], [projects]);
  const recentJournal = useMemo(() => journal.slice().sort((a, b) => b.date.localeCompare(a.date))[0], [journal]);
  const weekStart = useMemo(() => {
    const date = new Date(`${today}T12:00:00`);
    date.setDate(date.getDate() - ((date.getDay() + 6) % 7));
    return localDateKey(date);
  }, [today]);
  const weekEnd = useMemo(() => {
    const date = new Date(`${weekStart}T12:00:00`);
    date.setDate(date.getDate() + 6);
    return localDateKey(date);
  }, [weekStart]);
  const currentAccountEntries = scrapbookOwnerId === userId && isSignedIn ? scrapbookEntries : [];
  const weeklyMemories = useMemo(() => currentAccountEntries.filter(entry => entry.triedOn >= weekStart && entry.triedOn <= weekEnd), [currentAccountEntries, weekStart, weekEnd]);
  const completedCatalogTasks = useMemo(() => tasks.filter(task => task.sourceType === 'catalog' && task.completed && task.date >= weekStart && task.date <= weekEnd), [tasks, weekStart, weekEnd]);
  const catalogEntriesLinkedToCompletedTasks = useMemo(() => new Set(completedCatalogTasks.map(task => {
    const searchName = task.title.replace(/^Try\s+/i, '').trim().toLowerCase();
    const catalog = [...hobbies, ...activities].find(item => item.name.toLowerCase() === searchName);
    return catalog ? currentAccountEntries.find(entry => entry.activityId === catalog.id && entry.triedOn >= weekStart && entry.triedOn <= weekEnd)?.id : undefined;
  }).filter((id): id is string => Boolean(id))).size, [completedCatalogTasks, hobbies, activities, currentAccountEntries, weekStart, weekEnd]);

  useEffect(() => {
    if (!isSignedIn || !userId) {
      setScrapbookEntries([]);
      setScrapbookOwnerId(null);
      setScrapbookError('');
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
    setScrapbookError('');
    fetchScrapbook(requestGetToken).then(entries => {
      if (isCurrentSession()) {
        setScrapbookEntries(entries);
        setScrapbookOwnerId(requestUserId);
      }
    }).catch(error => {
      if (isCurrentSession()) setScrapbookError(error instanceof Error ? error.message : 'Your private scrapbook could not be loaded.');
    }).finally(() => {
      if (isCurrentSession()) setScrapbookLoading(false);
    });
    return () => { active = false; };
  }, [getToken, isSignedIn, userId, sessionId]);

  const retryScrapbookLoad = () => {
    if (!isSignedIn || !userId) return;
    const requestUserId = userId;
    const requestGetToken = getToken;
    const isCurrentSession = () => authRef.current.isSignedIn
      && authRef.current.userId === requestUserId
      && authRef.current.sessionId === sessionId
      && authRef.current.getToken === requestGetToken;
    setScrapbookLoading(true);
    setScrapbookError('');
    setScrapbookEntries([]);
    setScrapbookOwnerId(null);
    fetchScrapbook(requestGetToken).then(entries => {
      if (isCurrentSession()) {
        setScrapbookEntries(entries);
        setScrapbookOwnerId(requestUserId);
      }
    }).catch(error => {
      if (isCurrentSession()) setScrapbookError(error instanceof Error ? error.message : 'Your private scrapbook could not be loaded.');
    }).finally(() => {
      if (isCurrentSession()) setScrapbookLoading(false);
    });
  };

  const tryCatalogTask = async (task: (typeof todays)[number]) => {
    if (!isSignedIn || !userId) {
      router.push('/scrapbook' as never);
      return;
    }
    const searchName = task.title.replace(/^Try\s+/i, '').trim().toLowerCase();
    const catalog = [...hobbies, ...activities].find(item => item.name.toLowerCase() === searchName);
    if (!catalog) {
      setTryError(`Catalog details for “${task.title}” are not available. Nothing was added to your scrapbook.`);
      return;
    }
    const requestUserId = userId;
    const requestSessionId = sessionId;
    const requestGetToken = getToken;
    const isCurrentSession = () => authRef.current.isSignedIn
      && authRef.current.userId === requestUserId
      && authRef.current.sessionId === requestSessionId
      && authRef.current.getToken === requestGetToken;
    const flightKey = `${requestUserId}:${catalog.id}`;
    if (inFlightCatalogIds.current.has(flightKey)) return;
    inFlightCatalogIds.current.add(flightKey);
    setTryingCatalogId(flightKey);
    setTryError('');
    try {
      const latestEntries = await fetchScrapbook(requestGetToken);
      if (!isCurrentSession()) return;
      setScrapbookEntries(latestEntries);
      setScrapbookOwnerId(requestUserId);
      const existing = latestEntries.find(entry => entry.activityId === catalog.id);
      if (existing) {
        if (!task.completed) toggleTask(task.id);
        router.push({ pathname: '/scrapbook', params: { entryId: existing.id } } as never);
        return;
      }
      const entry = await createScrapbook(requestGetToken, {
        activityId: catalog.id,
        title: catalog.name,
        category: catalog.category || task.category,
        triedOn: localDateKey(),
        notes: 'reason' in catalog ? catalog.reason : catalog.description,
        rating: null,
        location: '',
        tags: catalog.tags ?? [],
        learned: '',
        tryAgain: null,
      });
      if (!isCurrentSession()) return;
      setScrapbookEntries(current => [entry, ...current.filter(item => item.id !== entry.id)]);
      setScrapbookOwnerId(requestUserId);
      if (!task.completed) toggleTask(task.id);
      router.push({ pathname: '/scrapbook', params: { entryId: entry.id } } as never);
    } catch (error) {
      if (isCurrentSession()) setTryError(error instanceof Error ? error.message : 'Could not save this tried activity to your scrapbook.');
    } finally {
      inFlightCatalogIds.current.delete(flightKey);
      if (isCurrentSession()) setTryingCatalogId(null);
    }
  };
  const add = () => { if (!draft.trim()) return; addTask({ title: draft.trim(), date: today, time: 'Anytime', category: 'Personal', priority: 'medium', completed: false, sourceType: 'custom' }); setDraft(''); setShowAdd(false); };
  const planDay = () => {
    const ideas = plannerText.split(/[\n,]+/).map(item => item.trim()).filter(Boolean).slice(0, 6);
    ideas.forEach((title, index) => {
      const hour = 9 + index;
       addTask({ title, date: today, time: `${String(hour).padStart(2, '0')}:00`, endTime: `${String(hour).padStart(2, '0')}:45`, category: 'Personal', priority: index === 0 ? 'high' : 'medium', completed: false, notes: 'Placed by Dilly Do’s local planner. Edit this task whenever you like.', sourceType: 'custom' });
    });
    if (ideas.length) { setPlannerText(''); setShowPlanner(false); router.push('/plan'); }
  };
  const refineWithAi = () => {
    if (!plannerText.trim()) return;
    aiPlan.mutate({ data: { text: plannerText } }, {
      onSuccess: result => setPlannerText(result.plan),
      onError: () => Alert.alert('AI is unavailable', 'Dilly Do could not refine that list right now. Your local planner is ready to create an editable plan instead.'),
    });
  };
  const liveDate = new Date(`${today}T12:00:00`);
  const seasonalContext = getSeasonalContext(liveDate);
  const tryingForCurrentUser = Boolean(userId && tryingCatalogId?.startsWith(`${userId}:`));
  return <Screen><Header eyebrow={liveDate.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })} title={`Hello ${displayName}`} action="Quick add" onAction={() => setShowAdd(true)} />
    <Card style={{ backgroundColor: colors.secondary, borderColor: colors.secondary }}>
      <View style={styles.row}><View style={{ flex: 1 }}><Text style={[local.kicker, { color: colors.secondaryForeground }]}>TODAY'S MOMENTUM</Text><Text style={[local.big, { color: colors.foreground }]}>{completed} of {todays.length} done</Text></View><View style={[local.progressRing, { borderColor: colors.primary }]}><Text style={{ color: colors.primary, fontWeight: '800' }}>{todays.length ? Math.round(completed / todays.length * 100) : 0}%</Text></View></View>
      <View style={[local.progressTrack, { backgroundColor: colors.card }]}><View style={[local.progressFill, { backgroundColor: colors.primary, width: `${todays.length ? completed / todays.length * 100 : 0}%` }]} /></View>
      <Text style={{ color: colors.mutedForeground, marginTop: 10 }}>Small steps count. Leave some room for yourself.</Text>
    </Card>
     <View style={local.sectionRow}><Text style={[local.section, { color: colors.foreground }]}>Next up</Text><Pressable onPress={() => router.push('/plan')}><Text style={{ color: colors.primary, fontWeight: '700' }}>See plan</Text></Pressable></View>
     <Card onPress={() => router.push('/important-projects' as never)}><View style={styles.row}><Ionicons name="star-outline" size={24} color={colors.primary} /><View style={{ marginLeft: 12, flex: 1 }}><Text style={[local.actionTitle, { color: colors.foreground, marginTop: 0 }]}>Important Projects</Text><Text style={{ color: colors.mutedForeground, fontSize: 12 }}>Keep your biggest little priorities close.</Text></View><Ionicons name="chevron-forward" size={19} color={colors.mutedForeground} /></View></Card>
     <View style={local.sectionRow}><Text style={[local.section, { color: colors.foreground }]}>Your project</Text><Pressable onPress={() => router.push('/(hub)/create' as never)}><Text style={{ color: colors.primary, fontWeight: '700' }}>All projects</Text></Pressable></View>
     {currentProject ? <Card onPress={() => router.push('/(hub)/create' as never)}><View style={styles.row}><View style={{ flex:  1 }}><Text style={[local.actionTitle, { color: colors.foreground, marginTop: 0 }]}>{currentProject.title}</Text><Text numberOfLines={2} style={{ color: colors.mutedForeground, lineHeight: 19 }}>{currentProject.description}</Text></View><Pill active={currentProject.subtasks.length > 0 && currentProject.subtasks.every(step => step.completed)}>{currentProject.subtasks.filter(step => step.completed).length}/{currentProject.subtasks.length} steps</Pill></View><View style={[local.progressTrack, { backgroundColor: colors.muted }]}><View style={[local.progressFill, { backgroundColor: colors.primary, width: `${currentProject.subtasks.length ? currentProject.subtasks.filter(step => step.completed).length / currentProject.subtasks.length * 100 : 0}%` }]} /></View>{currentProject.subtasks.length ? <View style={{ marginTop: 10 }}>{currentProject.subtasks.slice(-3).reverse().map(step => <View key={step.id} style={local.projectStep}><Ionicons name={step.completed ? 'checkmark-circle' : 'ellipse-outline'} size={17} color={step.completed ? colors.primary : colors.mutedForeground} /><Text numberOfLines={1} style={{ flex: 1, marginLeft: 8, color: step.completed ? colors.mutedForeground : colors.foreground, textDecorationLine: step.completed ? 'line-through' : 'none' }}>{step.title}</Text></View>)}</View> : <Text style={{ color: colors.mutedForeground, marginTop: 10 }}>No steps yet. Open the project to add its next small step.</Text>}</Card> : <Card onPress={() => router.push('/(hub)/create' as never)}><Text style={{ color: colors.mutedForeground }}>No project yet. Start one whenever something needs a few small steps.</Text></Card>}
     <View style={local.sectionRow}><Text style={[local.section, { color: colors.foreground }]}>A recent journal note</Text><Pressable onPress={() => router.push('/(hub)/journal' as never)}><Text style={{ color: colors.primary, fontWeight: '700' }}>Journal</Text></Pressable></View>
     {recentJournal ? <Card onPress={() => router.push('/(hub)/journal' as never)}><Text style={{ color: colors.mutedForeground, fontSize: 12 }}>{new Date(`${recentJournal.date}T12:00:00`).toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}</Text><Text style={[local.actionTitle, { color: colors.foreground, marginTop: 6 }]}>{recentJournal.title}</Text><Text numberOfLines={3} style={{ color: colors.mutedForeground, lineHeight: 20 }}>{recentJournal.body}</Text></Card> : <Card onPress={() => router.push('/(hub)/journal' as never)}><Text style={{ color: colors.mutedForeground }}>Your journal is quiet for now. Add a note whenever you want a little space to reflect.</Text></Card>}
     <Text style={[local.section, { color: colors.foreground, marginTop: 6, marginBottom: 11 }]}>Your spaces</Text>
     <View style={local.grid}>
       <Card onPress={() => router.push('/discover' as never)} style={local.quickLink}><Ionicons name="sparkles-outline" size={22} color={colors.primary} /><Text style={[local.quickLinkTitle, { color: colors.foreground }]}>Discover</Text></Card>
       <Card onPress={() => router.push('/(hub)/journal' as never)} style={local.quickLink}><Ionicons name="book-outline" size={22} color={colors.primary} /><Text style={[local.quickLinkTitle, { color: colors.foreground }]}>Journal</Text></Card>
       <Card onPress={() => router.push('/scrapbook' as never)} style={local.quickLink}><Ionicons name="albums-outline" size={22} color={colors.primary} /><Text style={[local.quickLinkTitle, { color: colors.foreground }]}>Scrapbook</Text></Card>
     </View>
      {isSignedIn ? <><View style={local.sectionRow}><Text style={[local.section, { color: colors.foreground }]}>Tried memories this week</Text><Pressable onPress={() => router.push('/scrapbook' as never)}><Text style={{ color: colors.primary, fontWeight: '700' }}>Open scrapbook</Text></Pressable></View>
        {scrapbookError ? <Card style={{ borderColor: colors.destructive }}><Text style={{ color: colors.destructive, fontWeight: '800' }}>Scrapbook sync is unavailable</Text><Text style={{ color: colors.mutedForeground, lineHeight: 19, marginTop: 5 }}>{scrapbookError}</Text><Pressable onPress={retryScrapbookLoad} style={{ alignSelf: 'flex-start', marginTop: 10 }}><Text style={{ color: colors.primary, fontWeight: '800' }}>Try again</Text></Pressable></Card>
          : <Card onPress={() => router.push('/scrapbook' as never)}><View style={styles.row}><View style={{ flex: 1 }}><Text style={[local.actionTitle, { color: colors.foreground, marginTop: 0 }]}>{scrapbookLoading ? 'Loading your memories…' : `${weeklyMemories.length} ${weeklyMemories.length === 1 ? 'memory' : 'memories'} this week`}</Text><Text style={{ color: colors.mutedForeground, lineHeight: 19 }}>{completedCatalogTasks.length ? `${catalogEntriesLinkedToCompletedTasks} of ${completedCatalogTasks.length} completed catalog ${completedCatalogTasks.length === 1 ? 'plan has' : 'plans have'} a matching scrapbook entry.` : 'Your count reflects actual saved scrapbook entries from this week.'}</Text></View><View style={[local.memoryCount, { backgroundColor: colors.card }]}><Text style={{ color: colors.primary, fontFamily: 'PlayfairDisplay_700Bold', fontSize: 20, fontWeight: '900' }}>{weeklyMemories.length}</Text></View></View>
            {weeklyMemories.length ? weeklyMemories.slice().sort((a, b) => b.triedOn.localeCompare(a.triedOn) || b.createdAt.localeCompare(a.createdAt)).slice(0, 3).map(entry => <View key={entry.id} style={local.memoryRow}><Ionicons name="albums-outline" size={17} color={colors.primary} /><View style={{ flex: 1, marginLeft: 8 }}><Text numberOfLines={1} style={{ color: colors.foreground, fontWeight: '700' }}>{entry.title}</Text><Text style={{ color: colors.mutedForeground, fontSize: 11, marginTop: 2 }}>{entry.triedOn} · {entry.category}</Text></View><Ionicons name="chevron-forward" size={17} color={colors.mutedForeground} /></View>) : !scrapbookLoading ? <Text style={{ color: colors.mutedForeground, marginTop: 10 }}>Memories you save will appear here.</Text> : null}
          </Card>}
      </> : null}
     <Card onPress={() => router.push('/weekly-review' as never)} style={{ backgroundColor: colors.accent, borderColor: colors.accent }}><View style={styles.row}><View style={{ flex: 1 }}><Text style={[local.actionTitle, { color: colors.foreground, marginTop: 0 }]}>A little Weekly Review</Text><Text style={{ color: colors.mutedForeground, lineHeight: 19 }}>Look back at your week and save a few thoughts privately on this device.</Text></View><Ionicons name="arrow-forward-circle-outline" size={27} color={colors.primary} /></View></Card>
     <Text style={[local.section, { color: colors.foreground, marginTop: 12, marginBottom: 12 }]}>Today's tasks & activities</Text>
     {openTodays.length === 0 ? <Card><Text style={{ color: colors.mutedForeground }}>{todays.length ? 'All done for today! Your finished items are saved in Tasks → Completed.' : 'Your day is open. Add one thing you want to make easier.'}</Text></Card> : openTodays.slice(0, 3).map(task => <Card key={task.id} style={{ paddingVertical: 14 }}><View style={styles.row}><IconButton name="ellipse-outline" color={colors.mutedForeground} accessibilityLabel={`Complete ${task.title}`} onPress={() => toggleTask(task.id)} /><View style={{ flex: 1, minWidth: 0, marginLeft: 13 }}><Text style={[local.task, { color: colors.foreground }]}>{task.title}</Text><Text style={{ color: colors.mutedForeground, marginTop: 4 }}><Text style={[local.taskTime, { color: colors.foreground }]}>{task.time}</Text> · {task.category}</Text></View><Pill active={task.priority === 'high'}>{task.priority}</Pill></View>{task.sourceType === 'catalog' ? <View style={local.tryRow}><Pressable onPress={() => { void tryCatalogTask(task); }} disabled={tryingForCurrentUser || scrapbookLoading && isSignedIn} style={[local.tryButton, { backgroundColor: colors.accent, opacity: tryingForCurrentUser || scrapbookLoading && isSignedIn ? 0.55 : 1 }]}><Ionicons name={isSignedIn ? 'albums-outline' : 'lock-closed-outline'} size={15} color={colors.primary} /><Text style={{ color: colors.primary, fontWeight: '800', marginLeft: 6 }}>{tryingForCurrentUser ? 'Saving memory…' : isSignedIn ? 'I Tried' : 'Sign in to sync'}</Text></Pressable></View> : null}</Card>)}
      {tryError ? <Card style={{ borderColor: colors.destructive }}><Text style={{ color: colors.destructive, fontWeight: '700' }}>{tryError}</Text><Pressable onPress={() => router.push('/scrapbook' as never)} style={{ alignSelf: 'flex-start', marginTop: 9 }}><Text style={{ color: colors.primary, fontWeight: '800' }}>Open scrapbook</Text></Pressable></Card> : null}
     <Text style={[local.section, { color: colors.foreground, marginTop: 12, marginBottom: 12 }]}>Make a plan from a feeling</Text>
     <View style={local.seasonRow}><Ionicons name="leaf-outline" size={16} color={colors.primary} /><Text style={{ color: colors.mutedForeground, marginLeft: 7 }}>{seasonalContext.atmosphere}</Text></View>
     <View style={local.grid}><Card onPress={() => setShowPlanner(true)} style={local.action}><Ionicons name="sparkles-outline" size={25} color={colors.primary} /><Text style={[local.actionTitle, { color: colors.foreground }]}>Plan my day</Text><Text style={{ color: colors.mutedForeground, fontSize: 12 }}>Turn a messy list into a gentle schedule</Text></Card><Card onPress={() => setShowCrazyDay(true)} style={local.action}><Ionicons name="dice-outline" size={25} color={colors.primary} /><Text style={[local.actionTitle, { color: colors.foreground }]}>{TEMPORARY_FREE_ACCESS ? 'Crazy Day · Free for now' : 'Crazy Day · Pro'}</Text><Text style={{ color: colors.mutedForeground, fontSize: 12 }}>Answer a quick quiz for a day built around your goals</Text></Card></View>
    <Modal visible={showAdd} transparent animationType="slide" onRequestClose={() => setShowAdd(false)}><View style={local.modalBackdrop}><View style={[local.modal, { backgroundColor: colors.card }]}><View style={styles.row}><Text style={[local.modalTitle, { color: colors.foreground }]}>Add to today</Text><IconButton name="close" onPress={() => setShowAdd(false)} /></View><Field value={draft} onChangeText={setDraft} placeholder="What would feel good to finish?" /><Pressable disabled={!canQuickAdd} onPress={add} style={[local.primaryButton, { backgroundColor: colors.primary, opacity: canQuickAdd ? 1 : 0.45 }]}><Text style={{ color: colors.primaryForeground, fontWeight: '800', textAlign: 'center' }}>Add task</Text></Pressable></View></View></Modal>
      <Modal visible={showPlanner} transparent animationType="slide" onRequestClose={() => setShowPlanner(false)}><View style={local.modalBackdrop}><View style={[local.modal, { backgroundColor: colors.card }]}><View style={styles.row}><Text style={[local.modalTitle, { color: colors.foreground }]}>Plan a gentler day</Text><IconButton name="close" onPress={() => setShowPlanner(false)} /></View><Text style={{ color: colors.mutedForeground, lineHeight: 20, marginBottom: 12 }}>List what you need or want to do, one item per line or separated by commas. Dilly Do will place short blocks with breathing room, and every result stays editable.</Text><Field value={plannerText} onChangeText={setPlannerText} placeholder={'School\nHomework\nTidy my desk\nFree time'} multiline /><Pressable onPress={refineWithAi} disabled={aiPlan.isPending || !canPlan} style={[local.aiButton, { borderColor: colors.primary, opacity: canPlan ? 1 : 0.45 }]}><Ionicons name="sparkles-outline" size={17} color={colors.primary} /><Text style={{ color: colors.primary, fontWeight: '800', marginLeft: 7 }}>{aiPlan.isPending ? 'Refining your list…' : 'Refine with AI'}</Text></Pressable><Pressable disabled={!canPlan} onPress={planDay} style={[local.primaryButton, { backgroundColor: colors.primary, opacity: canPlan ? 1 : 0.45 }]}><Text style={{ color: colors.primaryForeground, fontWeight: '800', textAlign: 'center' }}>Add editable plan</Text></Pressable></View></View></Modal>
    <CrazyDayPicker visible={showCrazyDay} onClose={() => setShowCrazyDay(false)} />
  </Screen>;
}
const local = StyleSheet.create({ kicker: { fontFamily: 'PlayfairDisplay_600SemiBold', fontSize: 11, fontWeight: '800', letterSpacing: 1.2 }, big: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 24, fontWeight: '700', marginTop: 5 }, progressRing: { height: 62, width: 62, borderRadius: 31, borderWidth: 5, alignItems: 'center', justifyContent: 'center' }, progressTrack: { height: 8, borderRadius: 8, marginTop: 17, overflow: 'hidden' }, progressFill: { height: 8, borderRadius: 8 }, sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, marginTop: 8 }, section: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 20, fontWeight: '700' }, task: { fontSize: 16, fontWeight: '600' }, taskTime: { fontWeight: '900' }, grid: { flexDirection: 'row', gap: 8 }, quickLink: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 86, paddingHorizontal: 7, paddingVertical: 11, marginBottom: 0 }, quickLinkTitle: { fontSize: 11, fontWeight: '700', marginTop: 6, textAlign: 'center' }, projectStep: { flexDirection: 'row', alignItems: 'center', marginTop: 8 }, memoryCount: { minWidth: 50, minHeight: 50, borderRadius: 18, alignItems: 'center', justifyContent: 'center', marginLeft: 10 }, memoryRow: { flexDirection: 'row', alignItems: 'center', marginTop: 12, paddingTop: 10, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: '#eaded8' }, tryRow: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: 10 }, tryButton: { minHeight: 36, paddingHorizontal: 11, borderRadius: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }, action: { flex: 1, minHeight: 138, marginBottom: 0 }, actionTitle: { fontFamily: 'PlayfairDisplay_700Bold', fontWeight: '700', fontSize: 16, marginTop: 16, marginBottom: 4 }, seasonRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 }, modalBackdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(31,22,22,.35)' }, modal: { borderTopLeftRadius: 26, borderTopRightRadius: 26, padding: 22, paddingBottom: 38 }, modalTitle: { fontFamily: 'PlayfairDisplay_700Bold', flex: 1, fontSize: 21, fontWeight: '700' }, aiButton: { padding: 13, borderRadius: 15, borderWidth: 1, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: 9 }, primaryButton: { padding: 15, borderRadius: 16, marginTop: 10 } });