import { Ionicons } from '@expo/vector-icons';
import { Stack, useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { ImageSourcePropType, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { HomeModal as Modal } from '@/components/HomeExit';
import { confirmAction } from '@/components/confirmAction';
import { Card, Field, Header, IconButton, Pill, Screen, styles, VisualImage } from '@/components/ui';
import { ImportantProject, useDillyDo } from '@/context/DillyDoContext';
import { useColors } from '@/hooks/useColors';
import { ProFeatureGate } from '@/components/ProFeatureGate';

type SourceType = ImportantProject['sourceType'];
type Priority = ImportantProject['priority'];
type SourceChoice = { id: string; name: string; description: string; image?: ImageSourcePropType; doodle?: ImportantProject['doodle'] };

const priorities: { value: Priority; label: string }[] = [
  { value: 'top', label: 'Top priority' },
  { value: 'high', label: 'High priority' },
  { value: 'normal', label: 'Normal' },
];

export default function ImportantProjectsScreen() {
  return <ProFeatureGate feature="Important Projects"><ImportantProjects /></ProFeatureGate>;
}

function ImportantProjects() {
  const colors = useColors();
  const router = useRouter();
  const { importantProjects, projects, hobbies, activities, addImportantProject, updateImportantProject, toggleImportantProject, deleteImportantProject, moveImportantProject } = useDillyDo();
  const [modalOpen, setModalOpen] = useState(false);
  const [viewing, setViewing] = useState<ImportantProject | null>(null);
  const [editing, setEditing] = useState<ImportantProject | null>(null);
  const [sourceType, setSourceType] = useState<SourceType>('custom');
  const [sourceQuery, setSourceQuery] = useState('');
  const [selectedSource, setSelectedSource] = useState<SourceChoice | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<Priority>('normal');

  const ordered = useMemo(() => [...importantProjects].sort((a, b) => a.order - b.order), [importantProjects]);
  const sourceChoices = useMemo(() => {
    const query = sourceQuery.trim().toLowerCase();
    if (sourceType === 'custom') return [];
    if (sourceType === 'project') return projects.map(item => ({ id: item.id, name: item.title, description: item.description })).filter(item => item.name.toLowerCase().includes(query));
    const all = sourceType === 'hobby' ? hobbies : sourceType === 'challenge' ? activities.filter(item => item.category === 'Food') : activities;
    return all.map(item => ({ id: item.id, name: item.name, description: 'reason' in item ? item.reason : item.description, image: item.image, doodle: item.doodle })).filter(item => item.name.toLowerCase().includes(query)).slice(0, 24);
  }, [sourceType, sourceQuery, projects, hobbies, activities]);

  const openNew = () => {
    setEditing(null); setSourceType('custom'); setSelectedSource(null); setSourceQuery('');
    setTitle(''); setDescription(''); setPriority('normal'); setModalOpen(true);
  };
  const openEdit = (project: ImportantProject) => {
    setEditing(project); setSourceType(project.sourceType); setSelectedSource(null); setSourceQuery('');
    setTitle(project.title); setDescription(project.description); setPriority(project.priority); setModalOpen(true);
  };
  const chooseSource = (item: SourceChoice) => {
    setSelectedSource(item);
    if (!title.trim()) setTitle(item.name);
    if (!description.trim()) setDescription(item.description);
  };
  const save = () => {
    if (!title.trim()) return;
    const payload = {
      title: title.trim(),
      description: description.trim() || 'A meaningful thing, one small step at a time.',
      priority,
      completed: editing?.completed ?? false,
      sourceType,
      sourceId: selectedSource?.id ?? (editing?.sourceType === sourceType ? editing.sourceId : undefined),
      doodle: selectedSource?.doodle ?? (editing?.sourceType === sourceType ? editing.doodle : undefined),
      image: selectedSource?.image ?? (editing?.sourceType === sourceType ? editing.image : undefined),
    } satisfies Omit<ImportantProject, 'id' | 'order' | 'createdAt'>;
    if (editing) updateImportantProject(editing.id, payload);
    else addImportantProject(payload);
    setModalOpen(false);
  };

  return <Screen>
    <Stack.Screen options={{ headerShown: false }} />
    <Header eyebrow="YOUR PRIORITIES" title="Important Projects" action="Exit" onAction={() => router.replace('/')} />
    <Card style={{ backgroundColor: colors.secondary, borderColor: colors.secondary }}>
      <View style={styles.row}><View style={[local.heroIcon, { backgroundColor: colors.card }]}><Ionicons name="star-outline" size={25} color={colors.primary} /></View><View style={{ flex: 1, marginLeft: 12 }}><Text style={[local.heroTitle, { color: colors.foreground }]}>Keep the things that matter close</Text><Text style={{ color: colors.mutedForeground, lineHeight: 19, marginTop: 4 }}>Save a hobby, challenge, activity, or personal project here when it deserves a little more attention.</Text></View></View>
      <Pressable onPress={openNew} style={[local.addButton, { backgroundColor: colors.primary }]}><Ionicons name="add" size={19} color={colors.primaryForeground} /><Text style={{ color: colors.primaryForeground, fontWeight: '900', marginLeft: 7 }}>Add an important project</Text></Pressable>
    </Card>
    <View style={local.sectionRow}><Text style={[local.heading, { color: colors.foreground }]}>Your priorities</Text><Pill>{ordered.length}</Pill></View>
    {ordered.length === 0 ? <Card><Ionicons name="sparkles-outline" size={25} color={colors.primary} /><Text style={[local.emptyTitle, { color: colors.foreground }]}>Nothing important saved yet</Text><Text style={{ color: colors.mutedForeground, lineHeight: 20, marginTop: 4 }}>Choose something you want to nurture, then give it a place here.</Text></Card> : ordered.map((project, index) => <ProjectCard key={project.id} project={project} colors={colors} isFirst={index === 0} isLast={index === ordered.length - 1} onOpen={() => setViewing(project)} onEdit={() => openEdit(project)} onToggle={() => toggleImportantProject(project.id)} onDelete={() => confirmAction('Remove important project?', `"${project.title}" will be removed from this list.`, () => deleteImportantProject(project.id))} onMoveUp={() => moveImportantProject(project.id, 'up')} onMoveDown={() => moveImportantProject(project.id, 'down')} />)}
    <Modal visible={!!viewing} transparent animationType="fade" onRequestClose={() => setViewing(null)}>
      <View style={local.centeredBackdrop}><View style={[local.detailModal, { backgroundColor: colors.card }]}>{viewing ? <><View style={styles.row}><Text style={[local.modalTitle, { color: colors.foreground, flex: 1 }]}>Project details</Text><IconButton name="close" accessibilityLabel="Close project details" onPress={() => setViewing(null)} /></View><VisualImage source={viewing.image} doodle={viewing.doodle} accessibilityLabel={`${viewing.title} illustration`} style={local.detailImage} icon="star-outline" /><Text style={[local.detailTitle, { color: colors.foreground }]}>{viewing.title}</Text><Text style={{ color: colors.mutedForeground, lineHeight: 21, marginTop: 7 }}>{viewing.description}</Text><View style={local.metaRow}><Pill active={viewing.priority === 'top'}>{priorities.find(item => item.value === viewing.priority)?.label}</Pill><Text style={{ color: colors.mutedForeground, fontSize: 12 }}>{viewing.completed ? 'Completed' : 'In progress'} · {viewing.sourceType}</Text></View><Pressable onPress={() => { const item = viewing; setViewing(null); openEdit(item); }} style={[local.saveButton, { backgroundColor: colors.primary }]}><Text style={{ color: colors.primaryForeground, fontWeight: '900', textAlign: 'center' }}>Edit project</Text></Pressable></> : null}</View></View>
    </Modal>
    <Modal visible={modalOpen} transparent animationType="slide" onRequestClose={() => setModalOpen(false)}>
      <KeyboardAvoidingView style={local.backdrop} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}><View style={[local.modal, { backgroundColor: colors.card }]}>
        <View style={styles.row}><View style={{ flex: 1 }}><Text style={[local.modalTitle, { color: colors.foreground }]}>{editing ? 'Edit important project' : 'Add something important'}</Text><Text style={{ color: colors.mutedForeground, marginTop: 3 }}>Make it yours, then choose how much attention it needs.</Text></View><IconButton name="close" onPress={() => setModalOpen(false)} /></View>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 10 }}>
          <Text style={[local.label, { color: colors.mutedForeground }]}>START WITH</Text>
          <View style={local.sourceRow}>{(['custom', 'project', 'hobby', 'activity', 'challenge'] as SourceType[]).map(type => <Pressable accessibilityRole="button" accessibilityState={{ selected: sourceType === type }} key={type} onPress={() => { setSourceType(type); setSelectedSource(null); setSourceQuery(''); }} style={[local.sourceButton, { backgroundColor: sourceType === type ? colors.primary : colors.secondary }]}><Text style={{ color: sourceType === type ? colors.primaryForeground : colors.secondaryForeground, fontWeight: '800', fontSize: 12 }}>{type[0].toUpperCase() + type.slice(1)}</Text></Pressable>)}</View>
          {sourceType !== 'custom' ? <><Field value={sourceQuery} onChangeText={setSourceQuery} placeholder={`Search ${sourceType}s`} /><View style={local.sourceList}>{sourceChoices.map(item => <Pressable accessibilityRole="button" accessibilityState={{ selected: selectedSource?.id === item.id }} key={item.id} onPress={() => chooseSource(item)} style={[local.sourceChoice, { borderColor: selectedSource?.id === item.id ? colors.primary : colors.border, backgroundColor: selectedSource?.id === item.id ? colors.secondary : colors.card }]}><Text style={{ color: colors.foreground, fontWeight: '800', flex: 1 }}>{item.name}</Text><Ionicons name={selectedSource?.id === item.id ? 'checkmark-circle' : 'add-circle-outline'} size={20} color={colors.primary} /></Pressable>)}</View></> : null}
          <Field value={title} onChangeText={setTitle} placeholder="Give it a name" />
          <Field value={description} onChangeText={setDescription} placeholder="A short description" multiline />
          <Text style={[local.label, { color: colors.mutedForeground }]}>PRIORITY</Text>
          <View style={local.priorityRow}>{priorities.map(item => <Pressable accessibilityRole="button" accessibilityState={{ selected: priority === item.value }} key={item.value} onPress={() => setPriority(item.value)} style={[local.priorityButton, { backgroundColor: priority === item.value ? colors.primary : colors.secondary }]}><Text style={{ color: priority === item.value ? colors.primaryForeground : colors.secondaryForeground, fontWeight: '800', fontSize: 12 }}>{priority === item.value ? '✓ ' : ''}{item.label}</Text></Pressable>)}</View>
          <Pressable disabled={!title.trim()} onPress={save} style={[local.saveButton, { backgroundColor: colors.primary, opacity: title.trim() ? 1 : .45 }]}><Text style={{ color: colors.primaryForeground, textAlign: 'center', fontWeight: '900' }}>{editing ? 'Save changes' : 'Save important project'}</Text></Pressable>
        </ScrollView>
      </View></KeyboardAvoidingView>
    </Modal>
  </Screen>;
}

function ProjectCard({ project, colors, isFirst, isLast, onOpen, onEdit, onToggle, onDelete, onMoveUp, onMoveDown }: { project: ImportantProject; colors: ReturnType<typeof useColors>; isFirst: boolean; isLast: boolean; onOpen: () => void; onEdit: () => void; onToggle: () => void; onDelete: () => void; onMoveUp: () => void; onMoveDown: () => void }) {
  const priority = priorities.find(item => item.value === project.priority)?.label ?? 'Normal';
  return <Card style={project.completed ? { opacity: .7 } : undefined}>
    <Pressable accessibilityRole="button" accessibilityLabel={`View details for ${project.title}`} onPress={onOpen}><View style={styles.row}><VisualImage source={project.image} doodle={project.doodle} accessibilityLabel={`${project.title} illustration`} style={local.projectImage} icon="star-outline" /><View style={{ flex: 1, marginLeft: 12 }}><Text style={[local.projectTitle, { color: colors.foreground, textDecorationLine: project.completed ? 'line-through' : 'none' }]}>{project.title}</Text><Text numberOfLines={2} style={{ color: colors.mutedForeground, lineHeight: 19, marginTop: 4 }}>{project.description}</Text></View><Ionicons name="chevron-forward" size={19} color={colors.mutedForeground} /></View></Pressable>
    <View style={local.metaRow}><Pill active={project.priority === 'top'}>{priority}</Pill><Text style={{ color: colors.mutedForeground, fontSize: 12 }}>{project.completed ? 'Completed' : 'In progress'}</Text></View>
    <View style={local.actionRow}><Pressable accessibilityRole="button" accessibilityState={{ checked: project.completed }} onPress={onToggle} style={[local.completeButton, { backgroundColor: project.completed ? colors.secondary : colors.primary }]}><Ionicons name={project.completed ? 'refresh-outline' : 'checkmark'} size={17} color={project.completed ? colors.primary : colors.primaryForeground} /><Text style={{ color: project.completed ? colors.primary : colors.primaryForeground, fontWeight: '900', marginLeft: 6 }}>{project.completed ? 'Reopen' : 'Mark complete'}</Text></Pressable><IconButton name="create-outline" accessibilityLabel={`Edit ${project.title}`} size={20} color={colors.primary} onPress={onEdit} /><IconButton name="trash-outline" accessibilityLabel={`Delete ${project.title}`} size={20} color={colors.mutedForeground} onPress={onDelete} /><View style={local.reorder}><IconButton name="chevron-up" accessibilityLabel={`Move ${project.title} up`} size={18} disabled={isFirst} color={isFirst ? colors.border : colors.mutedForeground} onPress={onMoveUp} /><IconButton name="chevron-down" accessibilityLabel={`Move ${project.title} down`} size={18} disabled={isLast} color={isLast ? colors.border : colors.mutedForeground} onPress={onMoveDown} /></View></View>
  </Card>;
}

const local = StyleSheet.create({
  heroIcon: { width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  heroTitle: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 18, fontWeight: '900' },
  addButton: { minHeight: 48, borderRadius: 15, marginTop: 16, alignItems: 'center', justifyContent: 'center', flexDirection: 'row' },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 7, marginBottom: 11 },
  heading: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 21, fontWeight: '900' },
  emptyTitle: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 17, fontWeight: '900', marginTop: 10 },
  projectImage: { width: 64, height: 55, borderRadius: 14 },
  projectTitle: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 17, fontWeight: '900' },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 15 },
  actionRow: { flexDirection: 'row', alignItems: 'center', marginTop: 14, gap: 8 },
  completeButton: { flex: 1, minHeight: 42, borderRadius: 13, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  reorder: { flexDirection: 'row', borderLeftWidth: 1, borderLeftColor: '#eaded8', paddingLeft: 4 },
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(31,22,22,.4)' },
  centeredBackdrop: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20, backgroundColor: 'rgba(31,22,22,.4)' },
  detailModal: { width: '100%', maxWidth: 520, borderRadius: 26, padding: 21 },
  detailImage: { width: '100%', height: 180, borderRadius: 18, marginTop: 12 },
  detailTitle: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 24, fontWeight: '900', marginTop: 16 },
  modal: { maxHeight: '92%', borderTopLeftRadius: 27, borderTopRightRadius: 27, padding: 21, paddingBottom: 35 },
  modalTitle: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 22, fontWeight: '900' },
  label: { fontSize: 11, letterSpacing: 1.1, fontWeight: '900', marginTop: 4, marginBottom: 8 },
  sourceRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginBottom: 13 },
  sourceButton: { paddingHorizontal: 11, paddingVertical: 9, borderRadius: 13 },
  sourceList: { maxHeight: 180, marginBottom: 8 },
  sourceChoice: { borderWidth: 1, borderRadius: 12, padding: 11, marginBottom: 7, flexDirection: 'row', alignItems: 'center' },
  priorityRow: { flexDirection: 'row', gap: 7, marginBottom: 4 },
  priorityButton: { flex: 1, paddingVertical: 11, borderRadius: 13, alignItems: 'center' },
  saveButton: { padding: 15, borderRadius: 15, marginTop: 14 },
});