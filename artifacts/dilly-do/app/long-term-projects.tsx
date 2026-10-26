import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@clerk/expo';
import { Stack, useRouter } from 'expo-router';
import React, { useMemo, useRef, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { HomeModal as Modal } from '@/components/HomeExit';
import { confirmAction } from '@/components/confirmAction';
import { Card, Field, Header, IconButton, Pill, Screen, styles } from '@/components/ui';
import { LongTermProject, useDillyDo } from '@/context/DillyDoContext';
import { useColors } from '@/hooks/useColors';
import { localDateKey } from '@/data/dateKeys';
import { createScrapbook, fetchScrapbook } from '@/lib/scrapbookApi';

const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const isValidDateKey = (value: string) => {
  if (!datePattern.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const parsed = new Date(year, month - 1, day);
  return parsed.getFullYear() === year && parsed.getMonth() === month - 1 && parsed.getDate() === day;
};
const readableDate = (value?: string) => {
  if (!value || !isValidDateKey(value)) return 'No date set';
  return new Date(`${value}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

type Draft = { title: string; description: string; targetDate: string; milestones: string };

const emptyDraft: Draft = { title: '', description: '', targetDate: '', milestones: '' };

export default function LongTermProjects() {
  return process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY ? <AccountProjects /> : <Projects />;
}

function AccountProjects() {
  const { isLoaded, isSignedIn, userId, getToken } = useAuth();
  return <Projects accountId={isLoaded && isSignedIn ? userId ?? null : null} getToken={getToken} />;
}

function Projects({ accountId = null, getToken }: { accountId?: string | null; getToken?: () => Promise<string | null> }) {
  const colors = useColors();
  const router = useRouter();
  const { longTermProjects, today, addLongTermProject, updateLongTermProject, deleteLongTermProject, addLongTermEntry, addLongTermMilestone, toggleLongTermMilestone } = useDillyDo();
  const [showArchived, setShowArchived] = useState(false);
  const [selected, setSelected] = useState<LongTermProject | null>(null);
  const [editing, setEditing] = useState<LongTermProject | null>(null);
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [modalOpen, setModalOpen] = useState(false);
  const [note, setNote] = useState('');
  const [milestone, setMilestone] = useState('');
  const [savingProjectId, setSavingProjectId] = useState<string | null>(null);
  const [scrapbookError, setScrapbookError] = useState('');
  const savingRef = useRef<string | null>(null);

  const visible = useMemo(() => longTermProjects
    .filter(project => showArchived ? project.archived : !project.archived)
    .sort((a, b) => Number(a.completed) - Number(b.completed) || b.updatedAt.localeCompare(a.updatedAt)), [longTermProjects, showArchived]);

  const openNew = () => {
    setEditing(null);
    setDraft(emptyDraft);
    setModalOpen(true);
  };

  const openEdit = (project: LongTermProject) => {
    setSelected(null);
    setEditing(project);
    setDraft({
      title: project.title,
      description: project.description,
      targetDate: project.targetDate ?? '',
      milestones: '',
    });
    setModalOpen(true);
  };

  const saveProject = () => {
    if (!draft.title.trim()) return;
    if (draft.targetDate.trim() && !isValidDateKey(draft.targetDate.trim())) {
      Alert.alert('Check the finish date', 'Use a real calendar date in YYYY-MM-DD format.');
      return;
    }
    const clean = {
      title: draft.title.trim(),
      description: draft.description.trim() || 'A bigger project, given room to grow.',
      targetDate: draft.targetDate.trim() || undefined,
    };
    if (editing) {
      updateLongTermProject(editing.id, clean);
    } else {
      addLongTermProject(clean, draft.milestones.split('\n').map(item => item.trim()).filter(Boolean));
    }
    setModalOpen(false);
    setEditing(null);
  };

  const saveCompletedProject = async (project: LongTermProject) => {
    if (!project.completed || !accountId || !getToken || savingRef.current) return;
    if (project.scrapbookSavedForUserId === accountId && project.scrapbookEntryId) return;
    savingRef.current = project.id;
    setSavingProjectId(project.id);
    setScrapbookError('');
    try {
      const tag = `long-term-complete:${project.id}`;
      const existing = (await fetchScrapbook(getToken)).find(entry => entry.tags.includes(tag));
      const entry = existing ?? await createScrapbook(getToken, {
        title: project.title,
        category: 'Project',
        triedOn: localDateKey(),
        notes: `${project.description}\n\nCompleted to-do list:\n${project.milestones.map(item => `✓ ${item.title}`).join('\n')}`.slice(0, 10000),
        rating: null,
        location: '',
        tags: [`project:${project.id}`, tag],
        learned: project.entries.map(item => `${item.date} · ${item.note}`).reverse().join('\n').slice(0, 10000),
        tryAgain: null,
      });
      updateLongTermProject(project.id, { scrapbookEntryId: entry.id, scrapbookSavedForUserId: accountId });
    } catch (error) {
      setScrapbookError(error instanceof Error ? error.message : 'Could not save this project to your scrapbook. Try again.');
    } finally {
      savingRef.current = null;
      setSavingProjectId(null);
    }
  };

  const toggleChecklistItem = (project: LongTermProject, itemId: string) => {
    const items = project.milestones.map(item => item.id === itemId ? { ...item, completed: !item.completed } : item);
    toggleLongTermMilestone(project.id, itemId);
    if (!project.completed && items.length > 0 && items.every(item => item.completed)) {
      void saveCompletedProject({ ...project, milestones: items, progress: 100, completed: true });
    }
  };

  const openProjectScrapbook = (project: LongTermProject) => {
    setSelected(null);
    router.push(`/scrapbook?projectId=${encodeURIComponent(project.id)}&projectTitle=${encodeURIComponent(project.title)}&entryId=${encodeURIComponent(project.scrapbookEntryId ?? '')}` as never);
  };

  const addNote = () => {
    if (!selected || !note.trim()) return;
    addLongTermEntry(selected.id, note, today);
    setNote('');
  };

  const addMilestone = () => {
    if (!selected || !milestone.trim()) return;
    addLongTermMilestone(selected.id, milestone);
    setMilestone('');
  };

  const refreshSelected = selected ? longTermProjects.find(project => project.id === selected.id) ?? null : null;

  return <>
    <Stack.Screen options={{ headerShown: false }} />
    <Screen>
      <Header eyebrow="PACE YOURSELF" title="Long-term Projects" action="Back" onAction={() => router.replace('/(tabs)/profile' as never)} />
      <Card style={{ backgroundColor: colors.secondary, borderColor: colors.secondary }}>
        <View style={styles.row}>
          <View style={[local.heroIcon, { backgroundColor: colors.card }]}><Ionicons name="briefcase-outline" size={26} color={colors.primary} /></View>
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={[local.heroTitle, { color: colors.foreground }]}>A file for the bigger things</Text>
            <Text style={{ color: colors.mutedForeground, lineHeight: 20, marginTop: 4 }}>Keep the finish line in sight without asking yourself to do everything today.</Text>
          </View>
        </View>
        <Pressable onPress={openNew} style={[local.addButton, { backgroundColor: colors.primary }]}><Ionicons name="add" size={19} color={colors.primaryForeground} /><Text style={{ color: colors.primaryForeground, fontWeight: '900', marginLeft: 7 }}>Add a long-term project</Text></Pressable>
      </Card>

      <View style={local.sectionRow}>
        <Text style={[local.heading, { color: colors.foreground }]}>{showArchived ? 'Archived projects' : 'Your projects'}</Text>
        <Pressable onPress={() => setShowArchived(value => !value)}><Text style={{ color: colors.primary, fontWeight: '800' }}>{showArchived ? 'Show active' : 'Show archived'}</Text></Pressable>
      </View>
      {visible.length === 0 ? <Card><Ionicons name={showArchived ? 'archive-outline' : 'leaf-outline'} size={26} color={colors.primary} /><Text style={[local.emptyTitle, { color: colors.foreground }]}>{showArchived ? 'No archived projects' : 'Nothing needs a long runway yet'}</Text><Text style={{ color: colors.mutedForeground, lineHeight: 20, marginTop: 5 }}>{showArchived ? 'Archived projects will stay here until you bring them back.' : 'Start with something you care about and give it a gentle finish line.'}</Text></Card> : visible.map(project => <ProjectCard key={project.id} project={project} colors={colors} onOpen={() => { setSelected(project); setNote(''); setMilestone(''); setScrapbookError(''); }} />)}
    </Screen>

    <Modal visible={Boolean(refreshSelected)} transparent animationType="slide" onRequestClose={() => setSelected(null)}>
      <View style={local.backdrop}><View style={[local.detailSheet, { backgroundColor: colors.card }]}>
        {refreshSelected ? <ScrollView showsVerticalScrollIndicator={false}>
          <View style={styles.row}><View style={{ flex: 1 }}><Text style={[local.modalTitle, { color: colors.foreground }]}>{refreshSelected.title}</Text><Text style={{ color: colors.mutedForeground, marginTop: 3 }}>{refreshSelected.completed ? 'Completed project' : 'In progress'}{refreshSelected.targetDate ? ` · Finish by ${readableDate(refreshSelected.targetDate)}` : ''}</Text></View><IconButton name="close" accessibilityLabel="Close project details" onPress={() => setSelected(null)} /></View>
          <Text style={{ color: colors.mutedForeground, lineHeight: 21, marginTop: 14 }}>{refreshSelected.description}</Text>
          <View style={local.progressHeader}><Text style={[local.sectionLabel, { color: colors.mutedForeground }]}>PROGRESS</Text><Text style={{ color: colors.foreground, fontWeight: '900' }}>{refreshSelected.progress}%</Text></View>
          <View style={[local.progressTrack, { backgroundColor: colors.muted }]}><View style={[local.progressFill, { width: `${refreshSelected.progress}%`, backgroundColor: colors.primary }]} /></View>
          <Text style={[local.sectionLabel, { color: colors.mutedForeground, marginTop: 22 }]}>PROJECT TO-DO LIST</Text>
          <Text style={{ color: colors.mutedForeground, marginTop: 5 }}>Tick every bubble to complete your project.</Text>
          {refreshSelected.milestones.length === 0 ? <Text style={{ color: colors.mutedForeground, marginTop: 8 }}>Add your first to-do below to get started.</Text> : refreshSelected.milestones.map(item => <Pressable key={item.id} accessibilityRole="checkbox" accessibilityState={{ checked: item.completed }} accessibilityLabel={item.title} onPress={() => toggleChecklistItem(refreshSelected, item.id)} style={local.milestoneRow}><Ionicons name={item.completed ? 'checkmark-circle' : 'ellipse-outline'} size={25} color={item.completed ? colors.primary : colors.mutedForeground} /><Text style={{ color: item.completed ? colors.mutedForeground : colors.foreground, textDecorationLine: item.completed ? 'line-through' : 'none', marginLeft: 9, flex: 1 }}>{item.title}</Text></Pressable>)}
          <View style={local.inlineAdd}><View style={{ flex: 1 }}><Field value={milestone} onChangeText={setMilestone} placeholder="Add a to-do" /></View><IconButton name="add-circle" onPress={addMilestone} color={milestone.trim() ? colors.primary : colors.mutedForeground} disabled={!milestone.trim()} accessibilityLabel="Add to-do" /></View>
          {refreshSelected.completed ? <View style={[local.scrapbookStatus, { backgroundColor: colors.secondary }]}>
            <Text style={{ color: colors.foreground, fontWeight: '900' }}>Project complete!</Text>
            <Text style={{ color: colors.mutedForeground, marginTop: 4, lineHeight: 19 }}>
              {!accountId ? 'Sign in to save your finished project and photos privately to your scrapbook.' : refreshSelected.scrapbookSavedForUserId === accountId && refreshSelected.scrapbookEntryId ? 'Saved to your private scrapbook. Add photos to remember it.' : savingProjectId === refreshSelected.id ? 'Saving to your private scrapbook…' : 'Save this project to your private scrapbook, then attach photos.'}
            </Text>
            {scrapbookError ? <Text accessibilityRole="alert" style={{ color: colors.destructive, marginTop: 9 }}>{scrapbookError}</Text> : null}
            <Pressable accessibilityRole="button" disabled={savingProjectId === refreshSelected.id} onPress={() => {
              if (!accountId) { setSelected(null); router.push('/sign-in' as never); }
              else if (refreshSelected.scrapbookSavedForUserId === accountId && refreshSelected.scrapbookEntryId) openProjectScrapbook(refreshSelected);
              else void saveCompletedProject(refreshSelected);
            }} style={[local.saveButton, { backgroundColor: colors.primary, opacity: savingProjectId === refreshSelected.id ? .6 : 1 }]}>
              <Text style={{ color: colors.primaryForeground, fontWeight: '900', textAlign: 'center' }}>{!accountId ? 'Sign in to save & add photos' : refreshSelected.scrapbookSavedForUserId === accountId && refreshSelected.scrapbookEntryId ? 'View scrapbook & add photos' : savingProjectId === refreshSelected.id ? 'Saving…' : 'Save to scrapbook'}</Text>
            </Pressable>
          </View> : null}

          <Text style={[local.sectionLabel, { color: colors.mutedForeground, marginTop: 22 }]}>PROGRESS NOTES</Text>
          <Text style={{ color: colors.mutedForeground, marginTop: 5, lineHeight: 19 }}>Write down what moved forward today. These notes become your project timeline.</Text>
          <Field value={note} onChangeText={setNote} placeholder="What did you complete or learn?" multiline />
          <Pressable disabled={!note.trim()} onPress={addNote} style={[local.saveButton, { backgroundColor: colors.primary, opacity: note.trim() ? 1 : .45 }]}><Text style={{ color: colors.primaryForeground, fontWeight: '900', textAlign: 'center' }}>Add progress note</Text></Pressable>
          {refreshSelected.entries.length === 0 ? <Text style={{ color: colors.mutedForeground, marginTop: 16 }}>Your first note will appear here with its date.</Text> : refreshSelected.entries.map(entry => <View key={entry.id} style={[local.entry, { borderColor: colors.border }]}><Text style={{ color: colors.primary, fontSize: 12, fontWeight: '900' }}>{readableDate(entry.date)}</Text><Text style={{ color: colors.foreground, lineHeight: 20, marginTop: 5 }}>{entry.note}</Text></View>)}

          <Pressable onPress={() => { setSelected(null); openEdit(refreshSelected); }} style={[local.secondaryButton, { borderColor: colors.border, marginTop: 16 }]}><Ionicons name="create-outline" size={17} color={colors.primary} /><Text style={{ color: colors.primary, fontWeight: '900', marginLeft: 6 }}>Edit project</Text></Pressable>
          <View style={local.detailActions}><Pressable onPress={() => updateLongTermProject(refreshSelected.id, { archived: !refreshSelected.archived })} style={[local.secondaryButton, { borderColor: colors.border }]}><Ionicons name="archive-outline" size={17} color={colors.mutedForeground} /><Text style={{ color: colors.mutedForeground, fontWeight: '800', marginLeft: 6 }}>{refreshSelected.archived ? 'Unarchive' : 'Archive'}</Text></Pressable><Pressable onPress={() => confirmAction('Delete long-term project?', `"${refreshSelected.title}" and its notes will be removed.`, () => { deleteLongTermProject(refreshSelected.id); setSelected(null); })} style={[local.secondaryButton, { borderColor: colors.border }]}><Ionicons name="trash-outline" size={17} color={colors.destructive} /><Text style={{ color: colors.destructive, fontWeight: '800', marginLeft: 6 }}>Delete</Text></Pressable></View>
        </ScrollView> : null}
      </View></View>
    </Modal>

    <Modal visible={modalOpen} transparent animationType="slide" onRequestClose={() => setModalOpen(false)}>
      <KeyboardAvoidingView style={local.backdrop} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}><View style={[local.formSheet, { backgroundColor: colors.card }]}>
        <View style={styles.row}><View style={{ flex: 1 }}><Text style={[local.modalTitle, { color: colors.foreground }]}>{editing ? 'Edit project file' : 'New long-term project'}</Text><Text style={{ color: colors.mutedForeground, marginTop: 3 }}>Give it a name, a direction, and as much time as it needs.</Text></View><IconButton name="close" onPress={() => setModalOpen(false)} /></View>
        <ScrollView showsVerticalScrollIndicator={false}><Field value={draft.title} onChangeText={title => setDraft(current => ({ ...current, title }))} placeholder="Project name" /><Field value={draft.description} onChangeText={description => setDraft(current => ({ ...current, description }))} placeholder="What would done feel like?" multiline /><Field value={draft.targetDate} onChangeText={targetDate => setDraft(current => ({ ...current, targetDate }))} placeholder="Predicted finish · YYYY-MM-DD" />{!editing ? <Field value={draft.milestones} onChangeText={milestones => setDraft(current => ({ ...current, milestones }))} placeholder="Starting to-dos, one per line (optional)" multiline /> : <Text style={{ color: colors.mutedForeground, lineHeight: 19, marginBottom: 12 }}>Your to-do list stays with this project. Add or check off items from its details.</Text>}<Pressable disabled={!draft.title.trim()} onPress={saveProject} style={[local.saveButton, { backgroundColor: colors.primary, opacity: draft.title.trim() ? 1 : .45 }]}><Text style={{ color: colors.primaryForeground, fontWeight: '900', textAlign: 'center' }}>{editing ? 'Save project changes' : 'Create project file'}</Text></Pressable></ScrollView>
      </View></KeyboardAvoidingView>
    </Modal>
  </>;
}

function ProjectCard({ project, colors, onOpen }: { project: LongTermProject; colors: ReturnType<typeof useColors>; onOpen: () => void }) {
  const lastEntry = project.entries[0];
  const milestoneCount = project.milestones.length;
  const completedMilestones = project.milestones.filter(item => item.completed).length;
  return <Card onPress={onOpen} style={project.completed ? { opacity: .72 } : undefined}>
    <View style={styles.row}><View style={{ flex: 1 }}><Text style={[local.cardTitle, { color: colors.foreground, textDecorationLine: project.completed ? 'line-through' : 'none' }]}>{project.title}</Text><Text numberOfLines={2} style={{ color: colors.mutedForeground, lineHeight: 19, marginTop: 4 }}>{project.description}</Text></View><Pill active={project.completed}>{project.completed ? 'Complete' : `${project.progress}%`}</Pill></View>
    <View style={local.cardMeta}><Text style={{ color: colors.mutedForeground, fontSize: 12 }}>{project.targetDate ? `Finish by ${readableDate(project.targetDate)}` : 'No predicted finish date'}</Text><Text style={{ color: colors.mutedForeground, fontSize: 12 }}>{milestoneCount ? `${completedMilestones}/${milestoneCount} to-dos` : 'Add your first to-do'}</Text></View>
    <View style={[local.progressTrack, { backgroundColor: colors.muted }]}><View style={[local.progressFill, { width: `${project.progress}%`, backgroundColor: colors.primary }]} /></View>
    <Text numberOfLines={1} style={{ color: colors.mutedForeground, fontSize: 12, marginTop: 10 }}>{lastEntry ? `Last note · ${readableDate(lastEntry.date)} · ${lastEntry.note}` : 'No progress notes yet · tap to open the file'}</Text>
  </Card>;
}

const local = StyleSheet.create({
  heroIcon: { width: 49, height: 49, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  heroTitle: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 18, fontWeight: '900' },
  addButton: { minHeight: 48, borderRadius: 15, marginTop: 16, alignItems: 'center', justifyContent: 'center', flexDirection: 'row' },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 7, marginBottom: 11 },
  heading: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 21, fontWeight: '900' },
  emptyTitle: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 18, fontWeight: '900', marginTop: 10 },
  cardTitle: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 18, fontWeight: '900' },
  cardMeta: { flexDirection: 'row', justifyContent: 'space-between', gap: 10, marginTop: 15 },
  progressTrack: { height: 8, borderRadius: 8, overflow: 'hidden', marginTop: 12 },
  progressFill: { height: 8, borderRadius: 8 },
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(31,22,22,.4)' },
  detailSheet: { maxHeight: '92%', borderTopLeftRadius: 27, borderTopRightRadius: 27, padding: 21, paddingBottom: 35 },
  formSheet: { maxHeight: '92%', borderTopLeftRadius: 27, borderTopRightRadius: 27, padding: 21, paddingBottom: 35 },
  modalTitle: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 23, fontWeight: '900' },
  progressHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 22 },
  sectionLabel: { fontSize: 11, letterSpacing: 1.2, fontWeight: '900' },
  milestoneRow: { flexDirection: 'row', alignItems: 'center', minHeight: 44, marginTop: 8 },
  scrapbookStatus: { padding: 14, borderRadius: 14, marginTop: 20 },
  inlineAdd: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10 },
  saveButton: { padding: 15, borderRadius: 15, marginTop: 14 },
  entry: { borderLeftWidth: 3, paddingLeft: 12, marginTop: 16 },
  detailActions: { flexDirection: 'row', gap: 9, marginTop: 16 },
  secondaryButton: { flex: 1, minHeight: 43, borderWidth: 1, borderRadius: 13, alignItems: 'center', justifyContent: 'center', flexDirection: 'row' },
});