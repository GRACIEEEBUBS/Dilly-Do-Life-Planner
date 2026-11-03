import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { HomeModal as Modal } from '@/components/HomeExit';
import { useColors } from '@/hooks/useColors';
import { useDillyDo, Task } from '@/context/DillyDoContext';
import { BubbleButton, Card, Field, Header, IconButton, Pill, Screen, styles, VisualImage } from '@/components/ui';
import { customItemIcon } from '@/data/customIcons';
import { confirmAction } from '@/components/confirmAction';

type ViewMode = 'day' | 'week' | 'month';
type Draft = Omit<Task, 'id' | 'createdAt'>;

const categories = ['Personal', 'School', 'Work', 'Hobby', 'Creative', 'Errands', 'Relaxation', 'Social', 'Movement'];
const priorities: Draft['priority'][] = ['low', 'medium', 'high'];
const pad = (value: number) => String(value).padStart(2, '0');
const toDateKey = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
const fromDateKey = (date: string) => new Date(`${date}T12:00:00`);
const readableDate = (date: string, options: Intl.DateTimeFormatOptions) => fromDateKey(date).toLocaleDateString('en-US', options);

function startOfWeek(date: Date) {
  const result = new Date(date);
  const day = result.getDay();
  result.setDate(result.getDate() - (day === 0 ? 6 : day - 1));
  return result;
}

function emptyDraft(date: string): Draft {
  return { title: '', date, time: '', endTime: '', category: 'Personal', priority: 'medium', completed: false, notes: '', repeat: 'none', reminder: false };
}

export default function Plan() {
  const colors = useColors();
  const params = useLocalSearchParams<{ date?: string }>();
  const { tasks, today, addTask, updateTask, toggleTask, deleteTask, duplicateTask, scheduleTaskReminder, cancelTaskReminder, notificationSupported } = useDillyDo();
  const [mode, setMode] = useState<ViewMode>('day');
  const requestedDate = typeof params.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(params.date) ? params.date : today;
  const [selectedDate, setSelectedDate] = useState(requestedDate);
  const [editing, setEditing] = useState<Task | null>(null);
  const [modal, setModal] = useState(false);
  const [calendarWidth, setCalendarWidth] = useState(0);
  const [draft, setDraft] = useState<Draft>(emptyDraft(today));
  useEffect(() => {
    if (requestedDate !== selectedDate) {
      setSelectedDate(requestedDate);
      setMode('day');
    }
  }, [requestedDate]);

  const weekDates = useMemo(() => {
    const monday = startOfWeek(fromDateKey(today));
    return Array.from({ length: 7 }, (_, index) => {
      const date = new Date(monday);
      date.setDate(monday.getDate() + index);
      return toDateKey(date);
    });
  }, [today]);

  const monthDates = useMemo(() => {
    const current = fromDateKey(selectedDate);
    const first = new Date(current.getFullYear(), current.getMonth(), 1);
    const last = new Date(current.getFullYear(), current.getMonth() + 1, 0);
    const leading = first.getDay() === 0 ? 6 : first.getDay() - 1;
    const cells = Array.from({ length: leading }, () => '');
    for (let day = 1; day <= last.getDate(); day += 1) {
      cells.push(toDateKey(new Date(current.getFullYear(), current.getMonth(), day)));
    }
    return cells;
  }, [selectedDate]);

  const activeTasks = useMemo(() => tasks.filter(task => !task.completed), [tasks]);
  const visible = activeTasks
    .filter(task => task.date === selectedDate)
    .sort((a, b) => (a.time || '99:99').localeCompare(b.time || '99:99'));

  const openNew = (date = selectedDate) => {
    setEditing(null);
    setDraft(emptyDraft(date));
    setModal(true);
  };

  const openEdit = (task: Task) => {
    setEditing(task);
    setDraft({
      title: task.title,
      date: task.date,
      time: task.time || '',
      endTime: task.endTime || '',
      category: task.category,
      priority: task.priority,
      completed: task.completed,
      notes: task.notes || '',
      repeat: task.repeat || 'none',
      reminder: Boolean(task.reminder),
      image: task.image,
      doodle: task.doodle,
      icon: task.icon,
    });
    setModal(true);
  };

  const save = async () => {
    if (!draft.title.trim()) return;
    const clean = {
      ...draft,
      title: draft.title.trim(),
      date: draft.date.trim() || selectedDate,
      time: draft.time?.trim() || 'Anytime',
      notes: draft.notes?.trim(),
      image: draft.image,
      doodle: draft.image ? undefined : draft.doodle,
      icon: draft.sourceType === 'catalog' ? draft.icon : customItemIcon(draft.title, draft.category),
    };
    if (editing) {
      const updated = { ...editing, ...clean };
      if (editing.notificationId) await cancelTaskReminder(editing);
      updateTask(editing.id, clean);
      if (updated.reminder && !(await scheduleTaskReminder(updated))) explainReminderFailure();
    } else {
      const taskId = addTask(clean);
      if (clean.reminder && !(await scheduleTaskReminder({ ...clean, id: taskId }))) explainReminderFailure();
    }
    setSelectedDate(clean.date);
    setModal(false);
  };

  const removeTask = async (task: Task) => {
    await cancelTaskReminder(task);
    deleteTask(task.id);
    if (editing?.id === task.id) {
      setEditing(null);
      setModal(false);
    }
  };

  const confirmDelete = (task: Task) => confirmAction('Delete task?', `"${task.title}" will be removed from your plan.`, () => removeTask(task));
  const explainReminderFailure = () => Alert.alert('Reminder not scheduled', notificationSupported ? 'Choose a valid future start time and allow notifications when prompted.' : 'Task reminders need the Dilly Do app on an iPhone or Android device.');

  const changeMonth = (amount: number) => {
    const current = fromDateKey(selectedDate);
    current.setMonth(current.getMonth() + amount, 1);
    setSelectedDate(toDateKey(current));
    setMode('month');
  };

  const pickActivityImage = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Photo permission needed', 'Allow photo access to add a personal image. You can still save the activity with a built-in category visual.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [4, 3], quality: 0.82 });
    if (!result.canceled && result.assets[0]?.uri) setDraft(current => ({ ...current, image: { uri: result.assets[0].uri } }));
  };

  return (
    <Screen>
      <Header eyebrow="YOUR PLAN" title="A little room for everything." action="Add" onAction={() => openNew()} />
      <View style={[local.modeBar, { backgroundColor: colors.secondary }]}>
        {(['day', 'week', 'month'] as ViewMode[]).map(item => (
          <Pressable key={item} onPress={() => setMode(item)} style={[local.modeButton, mode === item && { backgroundColor: colors.card }]}>
            <Text style={{ color: mode === item ? colors.foreground : colors.secondaryForeground, fontWeight: '800' }}>{item.toUpperCase()}</Text>
          </Pressable>
        ))}
      </View>

      {mode === 'day' && (
        <>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={local.dateStrip}>
            {weekDates.map(date => (
              <Pressable key={date} onPress={() => setSelectedDate(date)} style={[local.day, { backgroundColor: date === selectedDate ? colors.primary : colors.card, borderColor: colors.border }]}>
                <Text style={{ color: date === selectedDate ? colors.primaryForeground : colors.mutedForeground, fontSize: 11, fontWeight: '700' }}>{date === today ? 'TODAY' : readableDate(date, { weekday: 'short' }).toUpperCase()}</Text>
                <Text style={{ color: date === selectedDate ? colors.primaryForeground : colors.foreground, fontSize: 18, fontWeight: '800', marginTop: 5 }}>{fromDateKey(date).getDate()}</Text>
                {activeTasks.some(task => task.date === date) && <View style={[local.dot, { backgroundColor: date === selectedDate ? colors.primaryForeground : colors.primary }]} />}
              </Pressable>
            ))}
          </ScrollView>
          <View style={local.heading}>
            <View>
              <Text style={[local.dateTitle, { color: colors.foreground }]}>{selectedDate === today ? 'Today' : readableDate(selectedDate, { weekday: 'long' })}</Text>
              <Text style={{ color: colors.mutedForeground, marginTop: 3 }}>{readableDate(selectedDate, { month: 'long', day: 'numeric' })}</Text>
            </View>
            <Pill>{visible.length} {visible.length === 1 ? 'thing' : 'things'}</Pill>
          </View>
          <TaskList tasks={visible} colors={colors} onToggle={toggleTask} onEdit={openEdit} onDelete={confirmDelete} onDuplicate={duplicateTask} onAdd={() => openNew()} />
        </>
      )}

      {mode === 'week' && (
        <>
          <Text style={[local.sectionTitle, { color: colors.foreground }]}>Monday–Sunday</Text>
          {weekDates.map(date => {
            const dayTasks = activeTasks.filter(task => task.date === date).sort((a, b) => (a.time || '99:99').localeCompare(b.time || '99:99'));
            return (
              <Card key={date} style={{ borderColor: date === today ? colors.primary : colors.border }}>
                <Pressable onPress={() => { setSelectedDate(date); setMode('day'); }} style={styles.row}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: colors.foreground, fontWeight: '800', fontSize: 16 }}>{date === today ? 'Today' : readableDate(date, { weekday: 'long' })}</Text>
                    <Text style={{ color: colors.mutedForeground, marginTop: 3 }}>{readableDate(date, { month: 'short', day: 'numeric' })}</Text>
                  </View>
                  <Pill active={date === today}>{dayTasks.length} {dayTasks.length === 1 ? 'task' : 'tasks'}</Pill>
                </Pressable>
                {dayTasks.slice(0, 3).map(task => <MiniTask key={task.id} task={task} colors={colors} onToggle={() => toggleTask(task.id)} onEdit={() => openEdit(task)} />)}
                {dayTasks.length > 3 && <Text style={{ color: colors.mutedForeground, fontSize: 12, marginTop: 7 }}>+ {dayTasks.length - 3} more · tap the date to see all</Text>}
              </Card>
            );
          })}
        </>
      )}

      {mode === 'month' && (
        <>
          <View style={local.monthHeader}>
            <IconButton name="chevron-back" onPress={() => changeMonth(-1)} />
            <Text style={[local.monthTitle, { color: colors.foreground }]}>{readableDate(selectedDate, { month: 'long', year: 'numeric' })}</Text>
            <IconButton name="chevron-forward" onPress={() => changeMonth(1)} />
          </View>
          <View style={local.weekLabels}>{['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((label, index) => <Text key={`${label}-${index}`} style={[local.weekLabel, { color: colors.mutedForeground }]}>{label}</Text>)}</View>
          <View style={local.calendar} onLayout={event => setCalendarWidth(event.nativeEvent.layout.width)}>
            {monthDates.map((date, index) => {
              const count = date ? activeTasks.filter(task => task.date === date).length : 0;
              return <Pressable key={`${date || 'blank'}-${index}`} disabled={!date} onPress={() => { setSelectedDate(date); setMode('day'); }} style={[local.calendarCell, { width: calendarWidth ? Math.max(1, (calendarWidth - 30) / 7) : '12%', backgroundColor: date === selectedDate ? colors.accent : colors.card, borderColor: colors.border }]}>
                {date ? <><Text style={{ color: date === today ? colors.primary : colors.foreground, fontWeight: date === today ? '900' : '600' }}>{fromDateKey(date).getDate()}</Text>{count > 0 && <View style={[local.taskBadge, { backgroundColor: colors.primary }]}><Text style={{ color: colors.primaryForeground, fontSize: 10, fontWeight: '800' }}>{count}</Text></View>}</> : null}
              </Pressable>;
            })}
          </View>
          <Card style={{ marginTop: 16, backgroundColor: colors.secondary, borderColor: colors.secondary }}>
            <Text style={{ color: colors.secondaryForeground, fontWeight: '800' }}>Month view is connected</Text>
            <Text style={{ color: colors.foreground, marginTop: 5, lineHeight: 20 }}>Each count shows unfinished tasks. Tap a date to open its day. Finished tasks are saved under Tasks → Completed.</Text>
          </Card>
        </>
      )}

      <Modal visible={modal} transparent animationType="slide" onRequestClose={() => setModal(false)}>
        <View style={local.backdrop}>
          <View style={[local.modal, { backgroundColor: colors.card }]}>
            <View style={styles.row}><Text style={[local.modalTitle, { color: colors.foreground }]}>{editing ? 'Edit task' : 'New task'}</Text><IconButton name="close" onPress={() => setModal(false)} /></View>
            <ScrollView showsVerticalScrollIndicator={false}>
              <Field value={draft.title} onChangeText={title => setDraft(current => ({ ...current, title }))} placeholder="What needs a place in your day?" />
              <View style={local.twoFields}><View style={{ flex: 1 }}><Field value={draft.date} onChangeText={date => setDraft(current => ({ ...current, date }))} placeholder="Date · YYYY-MM-DD" /></View><View style={{ flex: 1 }}><Field value={draft.time || ''} onChangeText={time => setDraft(current => ({ ...current, time }))} placeholder="Start · 10:30" /></View></View>
              <Field value={draft.endTime || ''} onChangeText={endTime => setDraft(current => ({ ...current, endTime }))} placeholder="End time (optional)" />
              <Field value={draft.notes || ''} onChangeText={notes => setDraft(current => ({ ...current, notes }))} placeholder="Notes or a helpful first step" multiline />
               <BubbleButton onPress={() => { void pickActivityImage(); }} style={[local.photoButton, { borderColor: colors.border }]}><Ionicons name="image-outline" size={19} color={colors.primary} /><Text style={{ color: colors.foreground, fontWeight: '800', marginLeft: 8 }}>{draft.image ? 'Change activity photo' : 'Add a photo (optional)'}</Text></BubbleButton>
               {draft.image ? <VisualImage source={draft.image} style={local.photoPreview} icon="image-outline" /> : null}
              <Text style={[local.label, { color: colors.mutedForeground }]}>CATEGORY</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={local.choiceRow}>{categories.map(category => <Pressable key={category} onPress={() => setDraft(current => ({ ...current, category }))} style={[local.choice, { backgroundColor: draft.category === category ? colors.primary : colors.secondary }]}><Text style={{ color: draft.category === category ? colors.primaryForeground : colors.secondaryForeground, fontWeight: '700' }}>{category}</Text></Pressable>)}</ScrollView>
              <Text style={[local.label, { color: colors.mutedForeground }]}>PRIORITY</Text>
              <View style={local.choiceRow}>{priorities.map(priority => <Pressable key={priority} onPress={() => setDraft(current => ({ ...current, priority }))} style={[local.choice, { backgroundColor: draft.priority === priority ? colors.accent : colors.secondary }]}><Text style={{ color: colors.foreground, fontWeight: '700' }}>{priority}</Text></Pressable>)}</View>
              <Text style={[local.label, { color: colors.mutedForeground }]}>REPEAT</Text>
              <View style={local.choiceRow}>{(['none', 'daily', 'weekly', 'monthly'] as const).map(repeat => <Pressable key={repeat} onPress={() => setDraft(current => ({ ...current, repeat }))} style={[local.choice, { backgroundColor: draft.repeat === repeat ? colors.accent : colors.secondary }]}><Text style={{ color: colors.foreground, fontWeight: '700' }}>{repeat}</Text></Pressable>)}</View>
              <Pressable onPress={() => setDraft(current => ({ ...current, reminder: !current.reminder }))} style={[local.reminder, { borderColor: colors.border }]}>
                <Ionicons name={draft.reminder ? 'checkmark-circle' : 'ellipse-outline'} size={22} color={draft.reminder ? colors.primary : colors.mutedForeground} />
                <Text style={{ color: colors.foreground, marginLeft: 9, fontWeight: '700' }}>Remind me about this task</Text>
              </Pressable>
              <Pressable disabled={!draft.title.trim()} onPress={save} style={[local.saveButton, { backgroundColor: colors.primary, opacity: draft.title.trim() ? 1 : 0.45 }]}><Text style={{ color: colors.primaryForeground, textAlign: 'center', fontWeight: '900' }}>{editing ? 'Save changes' : 'Add to plan'}</Text></Pressable>
               {editing ? <Pressable onPress={() => confirmDelete(editing)} style={local.deleteButton}><Ionicons name="trash-outline" size={18} color="#a64b4b" /><Text style={{ color: '#a64b4b', fontWeight: '900', marginLeft: 7 }}>Delete task</Text></Pressable> : null}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

function TaskList({ tasks, colors, onToggle, onEdit, onDelete, onDuplicate, onAdd }: { tasks: Task[]; colors: ReturnType<typeof useColors>; onToggle: (id: string) => void; onEdit: (task: Task) => void; onDelete: (task: Task) => void; onDuplicate: (id: string) => void; onAdd: () => void }) {
  if (tasks.length === 0) return <Card><Ionicons name="leaf-outline" size={24} color={colors.primary} /><Text style={[local.emptyTitle, { color: colors.foreground }]}>Your day is wide open.</Text><Text style={{ color: colors.mutedForeground, lineHeight: 20 }}>Add your first task or keep this space open for something unexpected.</Text><Pressable onPress={onAdd} style={[local.inlineButton, { backgroundColor: colors.primary }]}><Text style={{ color: colors.primaryForeground, fontWeight: '800' }}>Add a task</Text></Pressable></Card>;
  return <>{tasks.map(task => <Card key={task.id}>
    <View style={styles.row}>
      <IconButton name="ellipse-outline" accessibilityLabel={`Complete ${task.title}`} color={colors.mutedForeground} onPress={() => onToggle(task.id)} />
      {task.image || task.doodle ? <VisualImage source={task.image} doodle={task.doodle} style={local.taskImage} icon="calendar-outline" /> : <View style={[local.taskIcon, { backgroundColor: colors.secondary }]}><Ionicons name={(task.icon ?? customItemIcon(task.title, task.category)) as keyof typeof Ionicons.glyphMap} size={22} color={colors.primary} /></View>}
      <View style={{ flex: 1, minWidth: 0, marginLeft: 13 }}>
        <Text style={[local.task, { color: colors.foreground }]}>{task.title}</Text>
        <Text style={{ color: colors.mutedForeground, marginTop: 5 }}><Text style={[local.taskTime, { color: colors.foreground }]}>{task.time || 'Anytime'}{task.endTime ? `–${task.endTime}` : ''}</Text> · {task.category}{task.reminder ? ' · Reminder on' : ''}</Text>
        {task.notes ? <Text style={{ color: colors.mutedForeground, marginTop: 6, lineHeight: 18 }} numberOfLines={2}>{task.notes}</Text> : null}
      </View>
    </View>
    <View style={local.taskActions}>
      <View style={{ marginRight: 'auto' }}><Pill active={task.priority === 'high'}>{task.priority}</Pill></View>
      <IconButton name="create-outline" accessibilityLabel={`Edit ${task.title}`} onPress={() => onEdit(task)} color={colors.primary} />
      <IconButton name="copy-outline" accessibilityLabel={`Duplicate ${task.title}`} onPress={() => onDuplicate(task.id)} color={colors.mutedForeground} />
      <IconButton name="trash-outline" accessibilityLabel={`Delete ${task.title}`} onPress={() => onDelete(task)} color={colors.mutedForeground} />
    </View>
  </Card>)}</>;
}

function MiniTask({ task, colors, onToggle, onEdit }: { task: Task; colors: ReturnType<typeof useColors>; onToggle: () => void; onEdit: () => void }) {
  return <View style={local.miniTask}><IconButton name={task.completed ? 'checkmark-circle' : 'ellipse-outline'} onPress={onToggle} color={task.completed ? colors.primary : colors.mutedForeground} size={19} /><Pressable onPress={onEdit} style={{ flex: 1, marginLeft: 8, paddingVertical: 4 }}><Text numberOfLines={1} style={{ color: task.completed ? colors.mutedForeground : colors.foreground, textDecorationLine: task.completed ? 'line-through' : 'none' }}>{task.time && task.time !== 'Anytime' ? `${task.time} · ` : ''}{task.title}</Text></Pressable></View>;
}

const local = StyleSheet.create({
  modeBar: { flexDirection: 'row', padding: 4, borderRadius: 17, marginBottom: 18 },
  modeButton: { flex: 1, paddingVertical: 10, borderRadius: 13, alignItems: 'center' },
  dateStrip: { gap: 8, paddingBottom: 4 },
  day: { width: 70, minHeight: 78, borderRadius: 17, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 5, height: 5, borderRadius: 3, marginTop: 5 },
  heading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 20, marginBottom: 12 },
  dateTitle: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 22, fontWeight: '800' },
  sectionTitle: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 21, fontWeight: '800', marginBottom: 12 },
  task: { fontSize: 16, fontWeight: '700' },
  taskImage: { width: 48, height: 48, borderRadius: 12, marginLeft: 9 },
  taskIcon: { width: 48, height: 48, borderRadius: 14, marginLeft: 9, alignItems: 'center', justifyContent: 'center' },
  taskTime: { fontWeight: '900' },
  taskActions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 8, marginTop: 13, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#eaded8' },
  miniTask: { flexDirection: 'row', alignItems: 'center', marginTop: 13 },
  emptyTitle: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 18, fontWeight: '800', marginTop: 11, marginBottom: 5 },
  inlineButton: { alignSelf: 'flex-start', paddingHorizontal: 14, paddingVertical: 11, borderRadius: 13, marginTop: 14 },
  monthHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 15 },
  monthTitle: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 20, fontWeight: '800' },
  weekLabels: { flexDirection: 'row', marginBottom: 6 },
  weekLabel: { flex: 1, textAlign: 'center', fontSize: 12, fontWeight: '800' },
  calendar: { flexDirection: 'row', flexWrap: 'wrap', gap: 5 },
  calendarCell: { aspectRatio: 0.9, borderRadius: 12, borderWidth: 1, alignItems: 'center', paddingTop: 9 },
  taskBadge: { minWidth: 18, height: 18, borderRadius: 9, alignItems: 'center', justifyContent: 'center', marginTop: 7, paddingHorizontal: 4 },
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(31,22,22,.35)' },
  modal: { maxHeight: '92%', borderTopLeftRadius: 26, borderTopRightRadius: 26, padding: 22, paddingBottom: 32 },
  modalTitle: { fontFamily: 'PlayfairDisplay_700Bold', flex: 1, fontSize: 22, fontWeight: '800', marginBottom: 17 },
  twoFields: { flexDirection: 'row', gap: 9 },
  label: { fontSize: 11, fontWeight: '900', letterSpacing: 1.1, marginTop: 5, marginBottom: 8 },
  choiceRow: { flexDirection: 'row', gap: 8, paddingBottom: 13 },
  choice: { paddingHorizontal: 12, paddingVertical: 9, borderRadius: 14 },
  reminder: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: 15, padding: 13, marginTop: 5 },
  photoButton: { borderWidth: 1, borderRadius: 15, padding: 13, flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  photoPreview: { width: '100%', height: 120, borderRadius: 15, marginTop: -4, marginBottom: 13 },
  saveButton: { padding: 15, borderRadius: 16, marginTop: 14 },
  deleteButton: { padding: 14, borderRadius: 16, marginTop: 9, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
});