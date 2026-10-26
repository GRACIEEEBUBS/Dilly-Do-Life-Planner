import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { HomeModal as Modal } from '@/components/HomeExit';
import { useColors } from '@/hooks/useColors';
import { Activity, Hobby, Project, ProjectStatus, Task, useDillyDo } from '@/context/DillyDoContext';
import { Card, Field, Header, IconButton, Pill, Screen, styles } from '@/components/ui';
import { CrazyDayPicker } from '@/components/CrazyDayPicker';
import { confirmAction } from '@/components/confirmAction';
import { customItemIcon } from '@/data/customIcons';

type ModalMode = 'project' | 'subtask' | 'editProject' | null;
type PendingProject = { title: string; description: string; steps: string[]; clearCustomFields?: boolean };

const templates = [
  { title: 'Room reset', description: 'A calmer space, one visible surface at a time.', steps: ['Collect rubbish', 'Put clothes away', 'Clear one surface', 'Vacuum'] },
  { title: 'Study session', description: 'Turn a fuzzy subject into a gentle first pass.', steps: ['Choose one topic', 'Gather materials', 'Work for 25 minutes', 'Take a proper break'] },
  { title: 'Trip preparation', description: 'Make leaving feel lighter and more organised.', steps: ['Choose what to bring', 'Make a packing list', 'Check essentials', 'Pack one small section'] },
];

export default function Create() {
  const colors = useColors();
  const params = useLocalSearchParams<{ projectGuidance?: string; ideaName?: string; ideaId?: string; ideaKind?: string }>();
  const { projects, tasks, bucket, today, hobbies, activities, generatedHobbies, savedHobbies, addTask, addProject, updateProject, deleteProject, addSubtask, toggleSubtask, deleteSubtask, moveSubtask, linkProjectStepTask, addBucket, toggleBucket, deleteBucket, scheduleTaskReminder, notificationSupported } = useDillyDo();
  const hobbyOptions = Array.from(new Map([...hobbies, ...generatedHobbies.filter(hobby => savedHobbies.includes(hobby.id))].map(hobby => [hobby.id, hobby])).values());
  const [projectTitle, setProjectTitle] = useState('');
  const [projectDescription, setProjectDescription] = useState('');
  const [projectCategory, setProjectCategory] = useState('Personal');
  const [projectStartDate, setProjectStartDate] = useState(today);
  const [projectTargetDate, setProjectTargetDate] = useState('');
  const [projectNotes, setProjectNotes] = useState('');
  const [projectTags, setProjectTags] = useState('');
  const [projectRelatedHobbyIds, setProjectRelatedHobbyIds] = useState<string[]>([]);
  const [projectRelatedActivityIds, setProjectRelatedActivityIds] = useState<string[]>([]);
  const [projectGuidanceName, setProjectGuidanceName] = useState<string | null>(null);
  const [showProjectGuidance, setShowProjectGuidance] = useState(true);
  const [bucketTitle, setBucketTitle] = useState('');
  const [subtaskTitle, setSubtaskTitle] = useState('');
  const [modal, setModal] = useState<ModalMode>(null);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editCategory, setEditCategory] = useState('Personal');
  const [editStartDate, setEditStartDate] = useState('');
  const [editTargetDate, setEditTargetDate] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [editTags, setEditTags] = useState('');
  const [editRelatedHobbyIds, setEditRelatedHobbyIds] = useState<string[]>([]);
  const [showCrazyDay, setShowCrazyDay] = useState(false);
  const [pendingProject, setPendingProject] = useState<PendingProject | null>(null);
  const [scheduleDate, setScheduleDate] = useState(today);
  const [scheduleTime, setScheduleTime] = useState('09:00');
  const [scheduleRepeat, setScheduleRepeat] = useState<NonNullable<Task['repeat']>>('none');
  const [scheduleReminder, setScheduleReminder] = useState(false);
  const canCreateProject = Boolean(projectTitle.trim());
  const canCreateBucket = Boolean(bucketTitle.trim());
  const canSaveSubtask = Boolean(activeProjectId && subtaskTitle.trim());
  const canSaveProjectEdit = Boolean(editingProject && editTitle.trim());

  useEffect(() => {
    const ideaId = typeof params.ideaId === 'string' ? params.ideaId : '';
    if (!ideaId || (params.ideaKind !== 'hobby' && params.ideaKind !== 'activity')) return;
    if (params.ideaKind === 'hobby') {
      setProjectRelatedHobbyIds(current => current.includes(ideaId) ? current : [...current, ideaId]);
    } else {
      setProjectRelatedActivityIds(current => current.includes(ideaId) ? current : [...current, ideaId]);
    }
    setProjectGuidanceName(typeof params.ideaName === 'string' ? params.ideaName : ideaId);
    router.setParams({ projectGuidance: undefined, ideaName: undefined, ideaId: undefined, ideaKind: undefined } as never);
  }, [params.ideaId, params.ideaKind, params.ideaName]);

  const beginProjectSchedule = (project: PendingProject) => {
    setPendingProject(project);
    setScheduleDate(today);
    setScheduleTime('09:00');
    setScheduleRepeat('none');
    setScheduleReminder(false);
  };

  const createProject = () => {
    if (!projectTitle.trim()) return;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(projectStartDate) || (projectTargetDate && !/^\d{4}-\d{2}-\d{2}$/.test(projectTargetDate))) {
      Alert.alert('Check your dates', 'Use YYYY-MM-DD for the start date and optional target date.');
      return;
    }
    addProject(projectTitle.trim(), projectDescription.trim(), [], customItemIcon(projectTitle.trim(), 'Project'), {
      category: projectCategory.trim() || 'Personal',
      startDate: projectStartDate,
      targetDate: projectTargetDate.trim() || undefined,
      notes: projectNotes.trim() || undefined,
      tags: projectTags.split(',').map(tag => tag.trim()).filter(Boolean),
      relatedHobbyIds: Array.from(new Set(projectRelatedHobbyIds)),
      relatedActivityIds: Array.from(new Set(projectRelatedActivityIds)),
    });
    setProjectTitle('');
    setProjectDescription('');
    setProjectCategory('Personal');
    setProjectStartDate(today);
    setProjectTargetDate('');
    setProjectNotes('');
    setProjectTags('');
    setProjectRelatedHobbyIds([]);
    setProjectRelatedActivityIds([]);
    setProjectGuidanceName(null);
    router.setParams({ projectGuidance: undefined, ideaName: undefined, ideaId: undefined, ideaKind: undefined } as never);
  };

  const scheduleProject = async () => {
    if (!pendingProject || !/^\d{4}-\d{2}-\d{2}$/.test(scheduleDate)) {
      Alert.alert('Choose a date', 'Use the date format YYYY-MM-DD.');
      return;
    }
    if (scheduleReminder && !/^\d{1,2}:\d{2}$/.test(scheduleTime)) {
      Alert.alert('Choose a reminder time', 'Use a time like 09:00 so the reminder has a real time to run.');
      return;
    }
    const icon = customItemIcon(pendingProject.title, 'Project');
    addProject(pendingProject.title, pendingProject.description, pendingProject.steps, icon, { category: 'Project', startDate: scheduleDate });
    const task = {
      title: pendingProject.title,
      date: scheduleDate,
      time: scheduleTime.trim() || 'Anytime',
      category: 'Project',
      priority: 'medium' as const,
      completed: false,
      notes: pendingProject.description,
      repeat: scheduleRepeat,
      reminder: scheduleReminder,
      icon,
    };
    const taskId = addTask(task);
    if (scheduleReminder && !(await scheduleTaskReminder({ ...task, id: taskId }))) {
      Alert.alert('Project saved, reminder not scheduled', notificationSupported ? 'Choose a future date and time and allow notifications when prompted.' : 'Reminders work in the Dilly Do app on iPhone and Android. The project is still in your schedule.');
    }
    if (pendingProject.clearCustomFields) {
      setProjectTitle('');
      setProjectDescription('');
    }
    setPendingProject(null);
  };

  const createBucket = () => {
    if (!bucketTitle.trim()) return;
    addBucket(bucketTitle.trim());
    setBucketTitle('');
  };

  const saveSubtask = () => {
    if (!activeProjectId || !subtaskTitle.trim()) return;
    addSubtask(activeProjectId, subtaskTitle.trim());
    setSubtaskTitle('');
    setModal(null);
  };

  const startEdit = (project: Project) => {
    setEditingProject(project);
    setEditTitle(project.title);
    setEditDescription(project.description);
    setEditCategory(project.category ?? 'Personal');
    setEditStartDate(project.startDate ?? '');
    setEditTargetDate(project.targetDate ?? '');
    setEditNotes(project.notes ?? '');
    setEditTags((project.tags ?? []).join(', '));
    setEditRelatedHobbyIds(project.relatedHobbyIds ?? []);
    setModal('editProject');
  };

  const saveProjectEdit = () => {
    if (!editingProject || !editTitle.trim()) return;
    if ((editStartDate && !/^\d{4}-\d{2}-\d{2}$/.test(editStartDate)) || (editTargetDate && !/^\d{4}-\d{2}-\d{2}$/.test(editTargetDate))) {
      Alert.alert('Check your dates', 'Use YYYY-MM-DD for dates, or leave them blank.');
      return;
    }
    updateProject(editingProject.id, { title: editTitle.trim(), description: editDescription.trim(), category: editCategory.trim() || 'Personal', startDate: editStartDate.trim() || undefined, targetDate: editTargetDate.trim() || undefined, notes: editNotes.trim() || undefined, tags: editTags.split(',').map(tag => tag.trim()).filter(Boolean), relatedHobbyIds: editRelatedHobbyIds });
    setModal(null);
    setEditingProject(null);
  };

  const planNextStep = (project: Project) => {
    const step = project.subtasks.find(item => !item.completed);
    if (!step) return;
    const existingTask = step.taskId ? tasks.find(task => task.id === step.taskId) : undefined;
    if (existingTask) {
      router.push(`/plan?date=${encodeURIComponent(existingTask.date)}` as never);
      return;
    }
    const taskId = addTask({ title: step.title, date: today, time: 'Anytime', category: project.category ?? 'Project', priority: 'medium', completed: false, notes: `${project.title}${project.notes ? ` · ${project.notes}` : ''}`, sourceType: 'project' });
    linkProjectStepTask(project.id, step.id, taskId);
  };

  return (
    <Screen>
      <Header eyebrow="MAKE SOMETHING" title="Where should we begin?" />
      {(projectGuidanceName || params.projectGuidance === 'discover') && showProjectGuidance ? <Card style={{ backgroundColor: colors.accent, borderColor: colors.accent }}><View style={styles.row}><View style={{ flex: 1 }}><Text style={{ color: colors.foreground, fontWeight: '900' }}>Start a project for this idea</Text><Text style={{ color: colors.mutedForeground, lineHeight: 20, marginTop: 4 }}>{projectGuidanceName ? `“${projectGuidanceName}” is selected and will be linked when you create this project.` : 'Create a project first, then return to Discover to link an idea.'}</Text></View><IconButton name="close" accessibilityLabel="Dismiss project guidance" onPress={() => setShowProjectGuidance(false)} /></View></Card> : null}
      <Card>
        <Ionicons name="folder-open-outline" size={25} color={colors.primary} />
        <Text style={[local.title, { color: colors.foreground }]}>New project</Text>
        <Text style={{ color: colors.mutedForeground, marginBottom: 14 }}>Break a big, fuzzy thing into steps you can actually see.</Text>
        <Field value={projectTitle} onChangeText={setProjectTitle} placeholder="Project name" />
        <Field value={projectDescription} onChangeText={setProjectDescription} placeholder="What would done feel like?" multiline />
        <Field value={projectCategory} onChangeText={setProjectCategory} placeholder="Category" />
        <Field value={projectStartDate} onChangeText={setProjectStartDate} placeholder="Start date · YYYY-MM-DD" />
        <Field value={projectTargetDate} onChangeText={setProjectTargetDate} placeholder="Optional target · YYYY-MM-DD" />
        <Field value={projectNotes} onChangeText={setProjectNotes} placeholder="Project notes (optional)" multiline />
        <Field value={projectTags} onChangeText={setProjectTags} placeholder="Related tags · comma separated" />
        <HobbyPicker hobbies={hobbyOptions} selectedIds={projectRelatedHobbyIds} onToggle={id => setProjectRelatedHobbyIds(current => current.includes(id) ? current.filter(item => item !== id) : [...current, id])} colors={colors} />
        {projectRelatedActivityIds.length > 0 ? <View style={local.relatedHobbies}><Text style={{ color: colors.mutedForeground, fontSize: 12 }}>Selected activity:</Text>{projectRelatedActivityIds.map(id => <Pressable key={id} accessibilityRole="button" accessibilityLabel={`Remove ${activities.find(activity => activity.id === id)?.name ?? id} activity link`} onPress={() => setProjectRelatedActivityIds(current => current.filter(item => item !== id))} style={[local.linkedLabel, { backgroundColor: colors.accent }]}><Text style={{ color: colors.accentForeground, fontSize: 12, fontWeight: '700' }}>{activities.find(activity => activity.id === id)?.name ?? id}</Text><Ionicons name="close-circle" size={15} color={colors.accentForeground} /></Pressable>)}</View> : null}
        <Pressable disabled={!canCreateProject} onPress={createProject} style={[local.button, { backgroundColor: colors.primary, opacity: canCreateProject ? 1 : 0.45 }]}><Text style={{ color: colors.primaryForeground, textAlign: 'center', fontWeight: '800' }}>Create project</Text></Pressable>
      </Card>

      <Text style={[local.heading, { color: colors.foreground }]}>Start with a template</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={local.templateGrid}>
        {templates.map(template => <Pressable key={template.title} onPress={() => beginProjectSchedule(template)} style={[local.template, { backgroundColor: colors.secondary }]}>
          <Ionicons name="sparkles-outline" size={21} color={colors.primary} />
          <Text style={{ color: colors.foreground, fontWeight: '700', marginTop: 9 }}>{template.title}</Text>
          <Text style={{ color: colors.mutedForeground, fontSize: 12, marginTop: 4 }}>{template.steps.length} gentle steps</Text>
        </Pressable>)}
      </ScrollView>

      <View style={local.sectionRow}><Text style={[local.heading, { color: colors.foreground, marginBottom: 0 }]}>Your projects</Text><Pill>{projects.length}</Pill></View>
      <Card onPress={() => router.push('/important-projects' as never)}><View style={styles.row}><Ionicons name="star-outline" size={24} color={colors.primary} /><View style={{ marginLeft: 12, flex: 1 }}><Text style={[local.title, { color: colors.foreground, marginTop: 0 }]}>Important Projects</Text><Text style={{ color: colors.mutedForeground }}>Save the things you want to keep moving forward.</Text></View><Ionicons name="chevron-forward" size={19} color={colors.mutedForeground} /></View></Card>
      {projects.length === 0 ? <Card><Text style={{ color: colors.mutedForeground }}>Got something big to tackle? Let’s break it into smaller steps.</Text></Card> : projects.map(project => <ProjectCard key={project.id} project={project} tasks={tasks} hobbies={hobbyOptions} activities={activities} colors={colors} onToggle={toggleSubtask} onAddSubtask={() => { setActiveProjectId(project.id); setModal('subtask'); }} onEdit={() => startEdit(project)} onDeleteHobby={id => updateProject(project.id, { relatedHobbyIds: (project.relatedHobbyIds ?? []).filter(item => item !== id) })} onDeleteActivity={id => updateProject(project.id, { relatedActivityIds: (project.relatedActivityIds ?? []).filter(item => item !== id) })} onDeleteSubtask={(stepId) => confirmAction('Delete this step?', 'This checklist step will be removed.', () => deleteSubtask(project.id, stepId))} onMoveSubtask={(stepId, direction) => moveSubtask(project.id, stepId, direction)} onPlanNext={() => planNextStep(project)} onStatus={(status) => updateProject(project.id, { status })} onDelete={() => confirmAction('Delete project?', 'Its subtasks will be removed too.', () => deleteProject(project.id))} />)}

      <Card style={{ backgroundColor: colors.accent, borderColor: colors.accent }}>
        <View style={styles.row}><Ionicons name="trophy-outline" size={25} color={colors.primary} /><View style={{ marginLeft: 12, flex: 1 }}><Text style={[local.title, { color: colors.foreground, marginTop: 0 }]}>Bucket list</Text><Text style={{ color: colors.mutedForeground }}>Keep the lovely ideas you do not want to lose.</Text></View><Pill>{bucket.filter(item => item.completed).length}/{bucket.length}</Pill></View>
        <View style={local.bucketAdd}><View style={{ flex: 1 }}><Field value={bucketTitle} onChangeText={setBucketTitle} placeholder="Something I want to experience..." /></View><IconButton name="add-circle" onPress={createBucket} color={canCreateBucket ? colors.primary : colors.mutedForeground} size={28} disabled={!canCreateBucket} /></View>
        {bucket.length === 0 ? <Text style={{ color: colors.mutedForeground }}>What is something you have always wanted to do?</Text> : bucket.map(item => <View key={item.id} style={local.bucketRow}><Pressable onPress={() => toggleBucket(item.id)} style={{ flex: 1, flexDirection: 'row', alignItems: 'center' }}><Ionicons name={item.completed ? 'checkmark-circle' : 'ellipse-outline'} size={21} color={item.completed ? colors.primary : colors.mutedForeground} /><Text style={{ flex: 1, color: item.completed ? colors.mutedForeground : colors.foreground, marginLeft: 9, textDecorationLine: item.completed ? 'line-through' : 'none' }}>{item.title}</Text></Pressable><IconButton name="trash-outline" size={19} color={colors.mutedForeground} onPress={() => confirmAction('Delete bucket-list item?', `"${item.title}" will be removed.`, () => deleteBucket(item.id))} /></View>)}
      </Card>

      <Card onPress={() => setShowCrazyDay(true)}><View style={styles.row}><Ionicons name="dice-outline" size={25} color={colors.primary} /><View style={{ marginLeft: 12, flex: 1 }}><Text style={[local.title, { color: colors.foreground, marginTop: 0 }]}>Crazy Day</Text><Text style={{ color: colors.mutedForeground }}>Pick a date and let Dilly Do build the complete schedule.</Text></View><Ionicons name="chevron-forward" size={20} color={colors.mutedForeground} /></View></Card>
      <Card onPress={() => router.push('/focus' as never)}><View style={styles.row}><Ionicons name="sunny-outline" size={25} color={colors.primary} /><View style={{ marginLeft: 12, flex: 1 }}><Text style={[local.title, { color: colors.foreground, marginTop: 0 }]}>Morning & Focus</Text><Text style={{ color: colors.mutedForeground }}>Build a gentle routine, schedule an opt-in reminder, or begin a quiet timer.</Text></View><Ionicons name="chevron-forward" size={20} color={colors.mutedForeground} /></View></Card>
      <Card onPress={() => addProject('Party plan', 'A simple editable plan for a relaxed get-together.', ['Choose the guest list', 'Plan food and drinks', 'Pick one easy game or activity', 'Set up the space', 'Make a quick cleanup plan'])}><View style={styles.row}><Ionicons name="balloon-outline" size={25} color={colors.primary} /><View style={{ marginLeft: 12, flex: 1 }}><Text style={[local.title, { color: colors.foreground, marginTop: 0 }]}>Party Mode</Text><Text style={{ color: colors.mutedForeground }}>Add an editable plan for food, games, setup, and cleanup.</Text></View><Ionicons name="add-circle-outline" size={20} color={colors.primary} /></View></Card>

      <Modal visible={modal !== null} transparent animationType="slide" onRequestClose={() => setModal(null)}>
        <View style={local.backdrop}><View style={[local.modal, { backgroundColor: colors.card }]}>
          <View style={styles.row}><Text style={[local.modalTitle, { color: colors.foreground }]}>{modal === 'subtask' ? 'Add a subtask' : 'Edit project'}</Text><IconButton name="close" onPress={() => setModal(null)} /></View>
          {modal === 'subtask' ? <><Field value={subtaskTitle} onChangeText={setSubtaskTitle} placeholder="What is the next visible step?" /><Pressable disabled={!canSaveSubtask} onPress={saveSubtask} style={[local.button, { backgroundColor: colors.primary, opacity: canSaveSubtask ? 1 : 0.45 }]}><Text style={{ color: colors.primaryForeground, textAlign: 'center', fontWeight: '800' }}>Add checklist step</Text></Pressable></> : <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} style={{ maxHeight: '78%' }}><Field value={editTitle} onChangeText={setEditTitle} placeholder="Project name" /><Field value={editDescription} onChangeText={setEditDescription} placeholder="Description" multiline /><Field value={editCategory} onChangeText={setEditCategory} placeholder="Category" /><Field value={editStartDate} onChangeText={setEditStartDate} placeholder="Start date · YYYY-MM-DD" /><Field value={editTargetDate} onChangeText={setEditTargetDate} placeholder="Optional target · YYYY-MM-DD" /><Field value={editNotes} onChangeText={setEditNotes} placeholder="Project notes" multiline /><Field value={editTags} onChangeText={setEditTags} placeholder="Tags · comma separated" /><HobbyPicker hobbies={hobbyOptions} selectedIds={editRelatedHobbyIds} onToggle={id => setEditRelatedHobbyIds(current => current.includes(id) ? current.filter(item => item !== id) : [...current, id])} colors={colors} /><Pressable disabled={!canSaveProjectEdit} onPress={saveProjectEdit} style={[local.button, { backgroundColor: colors.primary, opacity: canSaveProjectEdit ? 1 : 0.45 }]}><Text style={{ color: colors.primaryForeground, textAlign: 'center', fontWeight: '800' }}>Save project details</Text></Pressable></ScrollView>}
        </View></View>
      </Modal>
      <Modal visible={!!pendingProject} transparent animationType="slide" onRequestClose={() => setPendingProject(null)}>
        <View style={local.backdrop}><View style={[local.scheduleModal, { backgroundColor: colors.card }]}>
          <View style={styles.row}><Text style={[local.modalTitle, { color: colors.foreground, flex: 1 }]}>Add project to schedule</Text><IconButton name="close" accessibilityLabel="Close project scheduling" onPress={() => setPendingProject(null)} /></View>
          <Text style={[local.scheduleProjectTitle, { color: colors.foreground }]}>{pendingProject?.title}</Text>
          <Text style={{ color: colors.mutedForeground, lineHeight: 20, marginBottom: 15 }}>Choose when this project should appear. You can plan it once, every week, or every month.</Text>
          <Text style={[local.scheduleLabel, { color: colors.mutedForeground }]}>HOW OFTEN?</Text>
          <View style={local.scheduleChoices}>
            {([
              { value: 'none', label: 'One day' },
              { value: 'weekly', label: 'Every week' },
              { value: 'monthly', label: 'Every month' },
            ] as { value: NonNullable<Task['repeat']>; label: string }[]).map(choice => <Pressable key={choice.value} onPress={() => setScheduleRepeat(choice.value)} style={[local.scheduleChoice, { backgroundColor: scheduleRepeat === choice.value ? colors.primary : colors.secondary }]}><Text style={{ color: scheduleRepeat === choice.value ? colors.primaryForeground : colors.secondaryForeground, fontWeight: '800' }}>{choice.label}</Text></Pressable>)}
          </View>
          <Field value={scheduleDate} onChangeText={setScheduleDate} placeholder="Start date · YYYY-MM-DD" />
          <Field value={scheduleTime} onChangeText={setScheduleTime} placeholder="Start time · 09:00" />
          <Pressable accessibilityRole="switch" accessibilityState={{ checked: scheduleReminder }} onPress={() => setScheduleReminder(value => !value)} style={[local.reminderChoice, { borderColor: colors.border }]}>
            <Ionicons name={scheduleReminder ? 'checkmark-circle' : 'ellipse-outline'} size={22} color={scheduleReminder ? colors.primary : colors.mutedForeground} />
            <View style={{ flex: 1, marginLeft: 10 }}><Text style={{ color: colors.foreground, fontWeight: '800' }}>Remind me</Text><Text style={{ color: colors.mutedForeground, marginTop: 2, fontSize: 12 }}>Uses the chosen start date and time.</Text></View>
          </Pressable>
          <Pressable onPress={() => { void scheduleProject(); }} style={[local.button, { backgroundColor: colors.primary, marginTop: 14 }]}><Text style={{ color: colors.primaryForeground, textAlign: 'center', fontWeight: '900' }}>Add to schedule</Text></Pressable>
        </View></View>
      </Modal>
      <CrazyDayPicker visible={showCrazyDay} onClose={() => setShowCrazyDay(false)} />
    </Screen>
  );
}

function HobbyPicker({ hobbies, selectedIds, onToggle, colors }: { hobbies: Hobby[]; selectedIds: string[]; onToggle: (id: string) => void; colors: ReturnType<typeof useColors> }) {
  const hobbyById = new Map(hobbies.map(hobby => [hobby.id, hobby]));
  return <View style={local.hobbyPicker}>
    <Text style={{ color: colors.foreground, fontWeight: '800', marginBottom: 4 }}>Related hobbies (optional)</Text>
    <Text style={{ color: colors.mutedForeground, fontSize: 12, marginBottom: 8 }}>Choose from the catalog; saved hobbies are included.</Text>
    {selectedIds.length > 0 ? <View style={local.selectedHobbies}>{selectedIds.map(id => <Pressable key={id} accessibilityRole="button" accessibilityLabel={`Remove ${hobbyById.get(id)?.name ?? id} hobby link`} onPress={() => onToggle(id)} style={[local.hobbyChip, { backgroundColor: colors.accent }]}><Text numberOfLines={1} style={{ color: colors.accentForeground, fontSize: 12, fontWeight: '700' }}>{hobbyById.get(id)?.name ?? id}</Text><Ionicons name="close-circle" size={16} color={colors.accentForeground} /></Pressable>)}</View> : <Text style={{ color: colors.mutedForeground, fontSize: 12, marginBottom: 8 }}>No hobbies linked yet.</Text>}
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={local.hobbyOptions}>
      {hobbies.map(hobby => {
        const selected = selectedIds.includes(hobby.id);
        return <Pressable key={hobby.id} accessibilityRole="checkbox" accessibilityState={{ checked: selected }} onPress={() => onToggle(hobby.id)} style={[local.hobbyChip, { backgroundColor: selected ? colors.primary : colors.secondary }]}>
          <Text numberOfLines={1} style={{ color: selected ? colors.primaryForeground : colors.secondaryForeground, fontSize: 12, fontWeight: '700' }}>{hobby.name}</Text>
          {selected ? <Ionicons name="checkmark-circle" size={16} color={colors.primaryForeground} /> : null}
        </Pressable>;
      })}
    </ScrollView>
  </View>;
}

function ProjectCard({ project, tasks, hobbies, activities, colors, onToggle, onAddSubtask, onEdit, onDelete, onDeleteHobby, onDeleteActivity, onDeleteSubtask, onMoveSubtask, onPlanNext, onStatus }: {
  project: Project;
  tasks: Task[];
  hobbies: Hobby[];
  activities: Activity[];
  colors: ReturnType<typeof useColors>;
  onToggle: (projectId: string, subtaskId: string) => void;
  onAddSubtask: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onDeleteHobby: (id: string) => void;
  onDeleteActivity: (id: string) => void;
  onDeleteSubtask: (subtaskId: string) => void;
  onMoveSubtask: (subtaskId: string, direction: 'up' | 'down') => void;
  onPlanNext: () => void;
  onStatus: (status: ProjectStatus) => void;
}) {
  const completed = project.subtasks.filter(subtask => subtask.completed).length;
  const progress = project.subtasks.length ? Math.round(completed / project.subtasks.length * 100) : 0;
  const nextStep = project.subtasks.find(step => !step.completed);
  const hobbyById = new Map(hobbies.map(hobby => [hobby.id, hobby]));
  const activityById = new Map(activities.map(activity => [activity.id, activity]));
  return <Card>
    <View style={styles.row}>
      <View style={[local.projectIcon, { backgroundColor: colors.secondary }]}><Ionicons name={(project.icon ?? customItemIcon(project.title, 'Project')) as keyof typeof Ionicons.glyphMap} size={22} color={colors.primary} /></View>
      <View style={{ flex: 1, marginLeft: 11, minWidth: 0 }}><Text style={[local.projectTitle, { color: colors.foreground }]}>{project.title}</Text><Text style={{ color: colors.mutedForeground, marginTop: 3 }}>{project.description}</Text></View>
      <View style={local.projectActions}><IconButton name="create-outline" accessibilityLabel="Edit project" onPress={onEdit} color={colors.primary} size={20} /><IconButton name="trash-outline" accessibilityLabel="Delete project" onPress={onDelete} color={colors.mutedForeground} size={20} /></View>
    </View>
    <Text style={{ color: colors.mutedForeground, marginTop: 11 }}>{project.category ?? 'Personal'}{project.startDate ? ` · Starts ${project.startDate}` : ''}{project.targetDate ? ` · Target ${project.targetDate}` : ''}</Text>
    {project.notes ? <Text style={{ color: colors.foreground, marginTop: 7 }}>{project.notes}</Text> : null}
    {(project.tags ?? []).length > 0 ? <Text style={{ color: colors.primary, marginTop: 6 }}>Tags: {project.tags?.join(' · ')}</Text> : null}
    {(project.relatedHobbyIds ?? []).length > 0 ? <View style={local.relatedHobbies}><Text style={{ color: colors.mutedForeground, fontSize: 12 }}>Related hobbies:</Text>{project.relatedHobbyIds?.map(id => <Pressable key={id} accessibilityRole="button" accessibilityLabel={`Remove ${hobbyById.get(id)?.name ?? id} hobby link`} onPress={() => onDeleteHobby(id)} style={[local.linkedLabel, { backgroundColor: colors.accent }]}><Text style={{ color: colors.accentForeground, fontSize: 12, fontWeight: '700' }}>{hobbyById.get(id)?.name ?? id}</Text><Ionicons name="close-circle" size={15} color={colors.accentForeground} /></Pressable>)}</View> : null}
    {(project.relatedActivityIds ?? []).length > 0 ? <View style={local.relatedHobbies}><Text style={{ color: colors.mutedForeground, fontSize: 12 }}>Related activities:</Text>{project.relatedActivityIds?.map(id => <Pressable key={id} accessibilityRole="button" accessibilityLabel={`Remove ${activityById.get(id)?.name ?? id} activity link`} onPress={() => onDeleteActivity(id)} style={[local.linkedLabel, { backgroundColor: colors.accent }]}><Text style={{ color: colors.accentForeground, fontSize: 12, fontWeight: '700' }}>{activityById.get(id)?.name ?? id}</Text><Ionicons name="close-circle" size={15} color={colors.accentForeground} /></Pressable>)}</View> : null}
    <View style={[local.scrapbook, { backgroundColor: colors.secondary }]}>
      <View style={{ flex: 1 }}><Text style={{ color: colors.foreground, fontWeight: '800' }}>Project scrapbook</Text><Text style={{ color: colors.mutedForeground, fontSize: 12, lineHeight: 17, marginTop: 3 }}>Requires sign-in. Photos and memories are saved in your private project-related scrapbook, not a device-local gallery.</Text></View>
      <Pressable accessibilityRole="button" accessibilityLabel={`Add a photo or memory for ${project.title}`} onPress={() => router.push(`/scrapbook?projectId=${encodeURIComponent(project.id)}&projectTitle=${encodeURIComponent(project.title)}&new=1` as never)} style={local.scrapbookAction}><Ionicons name="add-circle-outline" size={18} color={colors.primary} /><Text style={{ color: colors.primary, fontSize: 12, fontWeight: '800', marginLeft: 5 }}>Add photo/memory</Text></Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel={`View scrapbook entries for ${project.title}`} onPress={() => router.push(`/scrapbook?projectId=${encodeURIComponent(project.id)}&projectTitle=${encodeURIComponent(project.title)}` as never)} style={local.scrapbookAction}><Ionicons name="albums-outline" size={18} color={colors.primary} /><Text style={{ color: colors.primary, fontSize: 12, fontWeight: '800', marginLeft: 5 }}>View entries</Text></Pressable>
    </View>
    <View style={local.statusChoices}>{(['active', 'completed', 'archived'] as ProjectStatus[]).map(status => <Pressable key={status} onPress={() => onStatus(status)} style={[local.statusChoice, { backgroundColor: (project.status ?? 'active') === status ? colors.primary : colors.secondary }]}><Text style={{ color: (project.status ?? 'active') === status ? colors.primaryForeground : colors.secondaryForeground, fontSize: 11, fontWeight: '800' }}>{status}</Text></Pressable>)}</View>
    <View style={local.progressRow}><View style={[local.progressTrack, { backgroundColor: colors.muted }]}><View style={[local.progressFill, { width: `${progress}%`, backgroundColor: colors.primary }]} /></View><Text style={{ color: colors.mutedForeground, fontSize: 12, fontWeight: '700' }}>{progress}% · {completed}/{project.subtasks.length}</Text></View>
    {project.subtasks.map((subtask, index) => {
      const linkedTask = tasks.find(task => task.id === subtask.taskId);
      return <View key={subtask.id} style={local.stepRow}>
        <Pressable onPress={() => onToggle(project.id, subtask.id)} accessibilityRole="checkbox" accessibilityState={{ checked: subtask.completed }} style={local.subtask}>
          <Ionicons name={subtask.completed ? 'checkmark-circle' : 'ellipse-outline'} size={20} color={subtask.completed ? colors.primary : colors.mutedForeground} />
          <View style={{ flex: 1 }}><Text style={{ color: subtask.completed ? colors.mutedForeground : colors.foreground, marginLeft: 8, textDecorationLine: subtask.completed ? 'line-through' : 'none' }}>{subtask.title}</Text>{linkedTask ? <Text style={{ color: linkedTask.completed ? colors.primary : colors.mutedForeground, fontSize: 11, marginLeft: 8, marginTop: 2 }}>{linkedTask.completed ? 'Planned task · complete' : 'Planned for today'}</Text> : null}</View>
        </Pressable>
        <View style={local.stepActions}><IconButton name="chevron-up" accessibilityLabel="Move step up" size={17} color={colors.mutedForeground} disabled={index === 0} onPress={() => onMoveSubtask(subtask.id, 'up')} /><IconButton name="chevron-down" accessibilityLabel="Move step down" size={17} color={colors.mutedForeground} disabled={index === project.subtasks.length - 1} onPress={() => onMoveSubtask(subtask.id, 'down')} /><IconButton name="trash-outline" accessibilityLabel="Delete checklist step" size={17} color={colors.mutedForeground} onPress={() => onDeleteSubtask(subtask.id)} /></View>
      </View>;
    })}
    <View style={local.stepLinks}>
      <Pressable onPress={onAddSubtask} style={local.addStep}><Ionicons name="add" size={17} color={colors.primary} /><Text style={{ color: colors.primary, fontWeight: '800', marginLeft: 5 }}>Add checklist step</Text></Pressable>
      {nextStep ? <Pressable onPress={onPlanNext} style={[local.planStep, { backgroundColor: colors.secondary }]}><Ionicons name={nextStep.taskId && tasks.some(task => task.id === nextStep.taskId) ? 'open-outline' : 'calendar-outline'} size={17} color={colors.primary} /><Text style={{ color: colors.secondaryForeground, fontWeight: '800', marginLeft: 5, flexShrink: 1 }}>{nextStep.taskId && tasks.some(task => task.id === nextStep.taskId) ? 'Open planned step' : `Plan next: ${nextStep.title}`}</Text></Pressable> : null}
    </View>
  </Card>;
}

const local = StyleSheet.create({
  title: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 18, fontWeight: '700', marginTop: 15, marginBottom: 6 },
  heading: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 21, fontWeight: '800', marginBottom: 12 },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 },
  button: { padding: 15, borderRadius: 15 },
  templateGrid: { gap: 9, paddingBottom: 13 },
  template: { width: 145, padding: 13, borderRadius: 16, minHeight: 105 },
  projectIcon: { width: 45, height: 45, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  projectTitle: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 17, fontWeight: '800' },
  projectActions: { gap: 13 },
  progressRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 16 },
  progressTrack: { flex: 1, height: 7, borderRadius: 7, overflow: 'hidden' },
  progressFill: { height: 7, borderRadius: 7 },
  subtask: { flexDirection: 'row', alignItems: 'center', marginTop: 14 },
  hobbyPicker: { marginBottom: 12 },
  selectedHobbies: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 8 },
  hobbyOptions: { flexDirection: 'row', gap: 6, paddingRight: 8 },
  hobbyChip: { flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: 13, paddingHorizontal: 10, paddingVertical: 8, maxWidth: 190 },
  relatedHobbies: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginTop: 8 },
  linkedLabel: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 12, paddingHorizontal: 8, paddingVertical: 5 },
  scrapbook: { borderRadius: 16, padding: 12, marginTop: 13, gap: 7 },
  scrapbookAction: { alignSelf: 'flex-start', minHeight: 40, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 9, borderRadius: 12 },
  statusChoices: { flexDirection: 'row', gap: 7, marginTop: 11 },
  statusChoice: { minHeight: 31, borderRadius: 12, paddingHorizontal: 11, alignItems: 'center', justifyContent: 'center' },
  stepRow: { flexDirection: 'row', alignItems: 'center' },
  stepActions: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  stepLinks: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 16, rowGap: 8 },
  planStep: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', marginTop: 16, paddingHorizontal: 10, paddingVertical: 8, borderRadius: 13, maxWidth: '100%' },
  addStep: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', marginTop: 16 },
  bucketAdd: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 15 },
  bucketRow: { flexDirection: 'row', alignItems: 'center', marginTop: 13 },
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(31,22,22,.35)' },
  modal: { borderTopLeftRadius: 26, borderTopRightRadius: 26, padding: 22, paddingBottom: 38 },
  scheduleModal: { borderTopLeftRadius: 26, borderTopRightRadius: 26, padding: 22, paddingBottom: 38 },
  modalTitle: { fontFamily: 'PlayfairDisplay_700Bold', flex: 1, fontSize: 21, fontWeight: '800', marginBottom: 17 },
  scheduleProjectTitle: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 19, fontWeight: '900', marginBottom: 5 },
  scheduleLabel: { fontSize: 11, fontWeight: '900', letterSpacing: 1.1, marginBottom: 8 },
  scheduleChoices: { flexDirection: 'row', gap: 7, marginBottom: 14 },
  scheduleChoice: { flex: 1, minHeight: 44, borderRadius: 13, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 },
  reminderChoice: { borderWidth: 1, borderRadius: 15, padding: 13, flexDirection: 'row', alignItems: 'center' },
});