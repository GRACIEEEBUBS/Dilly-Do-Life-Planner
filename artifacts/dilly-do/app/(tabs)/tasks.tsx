import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useColors } from '@/hooks/useColors';
import { Task, useDillyDo } from '@/context/DillyDoContext';
import { BubbleButton, Card, Field, Header, IconButton, Pill, Screen, VisualImage, styles } from '@/components/ui';
import { confirmAction } from '@/components/confirmAction';
import { customItemIcon } from '@/data/customIcons';

type Filter = 'open' | 'completed';

const readableDate = (date: string) => {
  const parsed = new Date(`${date}T12:00:00`);
  return parsed.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};

export default function Tasks() {
  const colors = useColors();
  const { tasks, toggleTask, deleteTask, cancelTaskReminder } = useDillyDo();
  const [filter, setFilter] = useState<Filter>('open');
  const [query, setQuery] = useState('');
  const openCount = tasks.filter(task => !task.completed).length;
  const completedCount = tasks.filter(task => task.completed).length;
  const visible = useMemo(() => tasks
    .filter(task => filter === 'open' ? !task.completed : task.completed)
    .filter(task => `${task.title} ${task.category} ${task.notes ?? ''}`.toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => `${a.date} ${a.time ?? ''}`.localeCompare(`${b.date} ${b.time ?? ''}`)), [tasks, filter, query]);
  const openTasks = visible.filter(task => !task.completed);
  const doneTasks = visible.filter(task => task.completed);
  const removeTask = async (task: Task) => {
    await cancelTaskReminder(task);
    deleteTask(task.id);
  };

  return (
    <Screen>
      <Header eyebrow="TASKS" title="Everything in one place." />
      <Card style={{ backgroundColor: colors.secondary, borderColor: colors.secondary }}>
        <View style={styles.row}><View style={{ flex: 1, minWidth: 0 }}><Text style={[local.kicker, { color: colors.secondaryForeground }]}>YOUR PROGRESS</Text><Text style={[local.big, { color: colors.foreground }]}>{completedCount} completed</Text><Text style={{ color: colors.mutedForeground, marginTop: 4 }}>{openCount} still in motion · finished items move to Completed.</Text></View><View style={[local.progressRing, { borderColor: colors.primary }]}><Text style={{ color: colors.primary, fontWeight: '900' }}>{tasks.length ? Math.round(completedCount / tasks.length * 100) : 0}%</Text></View></View>
      </Card>
      <BubbleButton onPress={() => router.push('/plan')} style={[local.planLink, { borderColor: colors.border }]}><Ionicons name="calendar-outline" size={18} color={colors.primary} /><Text style={{ color: colors.primary, fontWeight: '900', marginLeft: 8 }}>Open planner</Text></BubbleButton>
      <Field value={query} onChangeText={setQuery} placeholder={filter === 'open' ? 'Search to-do tasks' : 'Search completed tasks'} />
      <View style={[local.filterBar, { backgroundColor: colors.secondary }]}>
        {(['open', 'completed'] as Filter[]).map(item => <BubbleButton key={item} onPress={() => setFilter(item)} style={[local.filterButton, filter === item && { backgroundColor: colors.card }]}><Text style={{ color: filter === item ? colors.foreground : colors.secondaryForeground, fontWeight: '800' }}>{item === 'open' ? 'To do' : 'Completed'}</Text></BubbleButton>)}
      </View>

      {visible.length === 0 ? <Card><Ionicons name="search-outline" size={24} color={colors.primary} /><Text style={[local.emptyTitle, { color: colors.foreground }]}>Nothing here yet.</Text><Text style={{ color: colors.mutedForeground, lineHeight: 20 }}>Try another search or open the planner to add something new.</Text><BubbleButton onPress={() => router.push('/plan')} style={[local.planButton, { backgroundColor: colors.primary }]}><Text style={{ color: colors.primaryForeground, fontWeight: '900' }}>Open planner</Text></BubbleButton></Card> : <>
        {filter !== 'completed' && openTasks.length > 0 && <TaskSection title="To do" count={openTasks.length} tasks={openTasks} colors={colors} onToggle={toggleTask} onDelete={task => confirmAction('Delete task?', `"${task.title}" will be removed.`, () => removeTask(task))} />}
        {filter !== 'open' && doneTasks.length > 0 && <TaskSection title="Completed" count={doneTasks.length} tasks={doneTasks} colors={colors} onToggle={toggleTask} onDelete={task => confirmAction('Delete task?', `"${task.title}" will be removed.`, () => removeTask(task))} />}
      </>}
    </Screen>
  );
}

function TaskSection({ title, count, tasks, colors, onToggle, onDelete }: { title: string; count: number; tasks: Task[]; colors: ReturnType<typeof useColors>; onToggle: (id: string) => void; onDelete: (task: Task) => void }) {
  return <View><View style={local.sectionHeading}><Text style={[local.sectionTitle, { color: colors.foreground }]}>{title}</Text><Pill>{count}</Pill></View>{tasks.map(task => <Card key={task.id} style={local.taskCard}><View style={styles.row}><IconButton name={task.completed ? 'checkmark-circle' : 'ellipse-outline'} color={task.completed ? colors.primary : colors.mutedForeground} onPress={() => onToggle(task.id)} />{task.image || task.doodle ? <VisualImage source={task.image} doodle={task.doodle} style={local.taskImage} icon="calendar-outline" /> : <View style={[local.taskIcon, { backgroundColor: colors.secondary }]}><Ionicons name={(task.icon ?? customItemIcon(task.title, task.category)) as keyof typeof Ionicons.glyphMap} size={21} color={colors.primary} /></View>}<View style={{ flex: 1, marginLeft: 11 }}><Text style={[local.taskTitle, { color: task.completed ? colors.mutedForeground : colors.foreground, textDecorationLine: task.completed ? 'line-through' : 'none' }]}>{task.title}</Text><Text style={{ color: colors.mutedForeground, marginTop: 4 }}>{readableDate(task.date)} · <Text style={[local.taskTime, { color: colors.foreground }]}>{task.time || 'Anytime'}</Text> · {task.category}</Text>{task.reminder ? <View style={local.reminder}><Ionicons name="notifications-outline" size={13} color={colors.primary} /><Text style={{ color: colors.primary, fontSize: 12, fontWeight: '700', marginLeft: 4 }}>Reminder on</Text></View> : null}</View><IconButton name="trash-outline" color={colors.mutedForeground} onPress={() => onDelete(task)} /></View>{task.notes ? <Text style={{ color: colors.mutedForeground, lineHeight: 18, marginLeft: 36, marginTop: 9 }} numberOfLines={2}>{task.notes}</Text> : null}</Card>)}</View>;
}

const local = StyleSheet.create({
  kicker: { fontFamily: 'PlayfairDisplay_600SemiBold', fontSize: 11, fontWeight: '900', letterSpacing: 1.2 },
  big: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 24, fontWeight: '900', marginTop: 5 },
  progressRing: { height: 62, width: 62, flexShrink: 0, marginLeft: 10, borderRadius: 31, borderWidth: 5, alignItems: 'center', justifyContent: 'center' },
  filterBar: { flexDirection: 'row', padding: 4, borderRadius: 17, marginBottom: 18 },
  filterButton: { flex: 1, paddingVertical: 10, borderRadius: 13, alignItems: 'center' },
  sectionHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 11 },
  sectionTitle: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 21, fontWeight: '900' },
  taskCard: { paddingVertical: 14 },
  taskImage: { width: 46, height: 46, borderRadius: 12, marginLeft: 8 },
  taskIcon: { width: 46, height: 46, borderRadius: 14, marginLeft: 8, alignItems: 'center', justifyContent: 'center' },
  taskTime: { fontWeight: '900' },
  taskTitle: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 16, fontWeight: '800' },
  reminder: { flexDirection: 'row', alignItems: 'center', marginTop: 6 },
  emptyTitle: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 18, fontWeight: '900', marginTop: 10, marginBottom: 5 },
  planButton: { alignSelf: 'flex-start', paddingHorizontal: 15, paddingVertical: 12, borderRadius: 14, marginTop: 15 },
  planLink: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderRadius: 15, paddingVertical: 12, marginBottom: 14 },
});