import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import { Alert, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useColors } from '@/hooks/useColors';
import { getCategoryDoodle, useDillyDo } from '@/context/DillyDoContext';
import { Card, Field, Header, IconButton, Pill, Screen, styles } from '@/components/ui';
import { useCreateAiPlan } from '@workspace/api-client-react';
import { CrazyDayPicker } from '@/components/CrazyDayPicker';

export default function Home() {
  const colors = useColors(); const router = useRouter(); const { displayName, tasks, today, toggleTask, addTask } = useDillyDo();
  const [showAdd, setShowAdd] = useState(false); const [draft, setDraft] = useState('');
  const [showPlanner, setShowPlanner] = useState(false); const [plannerText, setPlannerText] = useState('');
  const [showCrazyDay, setShowCrazyDay] = useState(false);
  const aiPlan = useCreateAiPlan();
  const canQuickAdd = Boolean(draft.trim());
  const canPlan = Boolean(plannerText.trim());
  const todays = useMemo(() => tasks.filter(t => t.date === today), [tasks, today]);
  const completed = todays.filter(t => t.completed).length;
  const add = () => { if (!draft.trim()) return; addTask({ title: draft.trim(), date: today, time: 'Anytime', category: 'Personal', priority: 'medium', completed: false, doodle: getCategoryDoodle('Personal') }); setDraft(''); setShowAdd(false); };
  const planDay = () => {
    const ideas = plannerText.split(/[\n,]+/).map(item => item.trim()).filter(Boolean).slice(0, 6);
    ideas.forEach((title, index) => {
      const hour = 9 + index;
       addTask({ title, date: today, time: `${String(hour).padStart(2, '0')}:00`, endTime: `${String(hour).padStart(2, '0')}:45`, category: 'Personal', priority: index === 0 ? 'high' : 'medium', completed: false, notes: 'Placed by Dilly Do’s local planner. Edit this task whenever you like.', doodle: getCategoryDoodle('Personal') });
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
  const season = liveDate.getMonth() >= 2 && liveDate.getMonth() <= 4 ? 'SPRING' : liveDate.getMonth() >= 5 && liveDate.getMonth() <= 7 ? 'SUMMER' : liveDate.getMonth() >= 8 && liveDate.getMonth() <= 10 ? 'AUTUMN' : 'WINTER';
  return <Screen><Header eyebrow={liveDate.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })} title={`Hello ${displayName}`} action="Quick add" onAction={() => setShowAdd(true)} />
    <Card style={{ backgroundColor: colors.secondary, borderColor: colors.secondary }}>
      <View style={styles.row}><View style={{ flex: 1 }}><Text style={[local.kicker, { color: colors.secondaryForeground }]}>TODAY'S MOMENTUM</Text><Text style={[local.big, { color: colors.foreground }]}>{completed} of {todays.length} done</Text></View><View style={[local.progressRing, { borderColor: colors.primary }]}><Text style={{ color: colors.primary, fontWeight: '800' }}>{todays.length ? Math.round(completed / todays.length * 100) : 0}%</Text></View></View>
      <View style={[local.progressTrack, { backgroundColor: colors.card }]}><View style={[local.progressFill, { backgroundColor: colors.primary, width: `${todays.length ? completed / todays.length * 100 : 0}%` }]} /></View>
      <Text style={{ color: colors.mutedForeground, marginTop: 10 }}>Small steps count. Leave some room for yourself.</Text>
    </Card>
     <View style={local.sectionRow}><Text style={[local.section, { color: colors.foreground }]}>Next up</Text><Pressable onPress={() => router.push('/plan')}><Text style={{ color: colors.primary, fontWeight: '700' }}>See plan</Text></Pressable></View>
     <Card onPress={() => router.push('/important-projects' as never)}><View style={styles.row}><Ionicons name="star-outline" size={24} color={colors.primary} /><View style={{ marginLeft: 12, flex: 1 }}><Text style={[local.actionTitle, { color: colors.foreground, marginTop: 0 }]}>Important Projects</Text><Text style={{ color: colors.mutedForeground, fontSize: 12 }}>Keep your biggest little priorities close.</Text></View><Ionicons name="chevron-forward" size={19} color={colors.mutedForeground} /></View></Card>
    {todays.length === 0 ? <Card><Text style={{ color: colors.mutedForeground }}>Your day is open. Add one thing you want to make easier.</Text></Card> : todays.slice(0, 3).map(task => <Card key={task.id} style={{ paddingVertical: 14 }}><View style={styles.row}><IconButton name={task.completed ? 'checkmark-circle' : 'ellipse-outline'} color={task.completed ? colors.primary : colors.mutedForeground} onPress={() => toggleTask(task.id)} /><View style={{ flex: 1, marginLeft: 13 }}><Text style={[local.task, { color: task.completed ? colors.mutedForeground : colors.foreground, textDecorationLine: task.completed ? 'line-through' : 'none' }]}>{task.title}</Text><Text style={{ color: colors.mutedForeground, marginTop: 4 }}>{task.time} · {task.category}</Text></View><Pill active={task.priority === 'high'}>{task.priority}</Pill></View></Card>)}
     <Text style={[local.section, { color: colors.foreground, marginTop: 12, marginBottom: 12 }]}>Make a plan from a feeling</Text>
     <View style={local.seasonRow}><Ionicons name="leaf-outline" size={16} color={colors.primary} /><Text style={{ color: colors.mutedForeground, marginLeft: 7 }}>It’s {season.toLowerCase()} · your plan can stay light.</Text></View>
     <View style={local.grid}><Card onPress={() => setShowPlanner(true)} style={local.action}><Ionicons name="sparkles-outline" size={25} color={colors.primary} /><Text style={[local.actionTitle, { color: colors.foreground }]}>Plan my day</Text><Text style={{ color: colors.mutedForeground, fontSize: 12 }}>Turn a messy list into a gentle schedule</Text></Card><Card onPress={() => setShowCrazyDay(true)} style={local.action}><Ionicons name="dice-outline" size={25} color={colors.primary} /><Text style={[local.actionTitle, { color: colors.foreground }]}>Crazy Day</Text><Text style={{ color: colors.mutedForeground, fontSize: 12 }}>Pick a date and get a complete surprise schedule</Text></Card></View>
    <Modal visible={showAdd} transparent animationType="slide" onRequestClose={() => setShowAdd(false)}><View style={local.modalBackdrop}><View style={[local.modal, { backgroundColor: colors.card }]}><View style={styles.row}><Text style={[local.modalTitle, { color: colors.foreground }]}>Add to today</Text><IconButton name="close" onPress={() => setShowAdd(false)} /></View><Field value={draft} onChangeText={setDraft} placeholder="What would feel good to finish?" /><Pressable disabled={!canQuickAdd} onPress={add} style={[local.primaryButton, { backgroundColor: colors.primary, opacity: canQuickAdd ? 1 : 0.45 }]}><Text style={{ color: colors.primaryForeground, fontWeight: '800', textAlign: 'center' }}>Add task</Text></Pressable></View></View></Modal>
      <Modal visible={showPlanner} transparent animationType="slide" onRequestClose={() => setShowPlanner(false)}><View style={local.modalBackdrop}><View style={[local.modal, { backgroundColor: colors.card }]}><View style={styles.row}><Text style={[local.modalTitle, { color: colors.foreground }]}>Plan a gentler day</Text><IconButton name="close" onPress={() => setShowPlanner(false)} /></View><Text style={{ color: colors.mutedForeground, lineHeight: 20, marginBottom: 12 }}>List what you need or want to do, one item per line or separated by commas. Dilly Do will place short blocks with breathing room, and every result stays editable.</Text><Field value={plannerText} onChangeText={setPlannerText} placeholder={'School\nHomework\nTidy my desk\nFree time'} multiline /><Pressable onPress={refineWithAi} disabled={aiPlan.isPending || !canPlan} style={[local.aiButton, { borderColor: colors.primary, opacity: canPlan ? 1 : 0.45 }]}><Ionicons name="sparkles-outline" size={17} color={colors.primary} /><Text style={{ color: colors.primary, fontWeight: '800', marginLeft: 7 }}>{aiPlan.isPending ? 'Refining your list…' : 'Refine with AI'}</Text></Pressable><Pressable disabled={!canPlan} onPress={planDay} style={[local.primaryButton, { backgroundColor: colors.primary, opacity: canPlan ? 1 : 0.45 }]}><Text style={{ color: colors.primaryForeground, fontWeight: '800', textAlign: 'center' }}>Add editable plan</Text></Pressable></View></View></Modal>
    <CrazyDayPicker visible={showCrazyDay} onClose={() => setShowCrazyDay(false)} />
  </Screen>;
}
const local = StyleSheet.create({ kicker: { fontFamily: 'PlayfairDisplay_600SemiBold', fontSize: 11, fontWeight: '800', letterSpacing: 1.2 }, big: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 24, fontWeight: '700', marginTop: 5 }, progressRing: { height: 62, width: 62, borderRadius: 31, borderWidth: 5, alignItems: 'center', justifyContent: 'center' }, progressTrack: { height: 8, borderRadius: 8, marginTop: 17, overflow: 'hidden' }, progressFill: { height: 8, borderRadius: 8 }, sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, marginTop: 8 }, section: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 20, fontWeight: '700' }, task: { fontSize: 16, fontWeight: '600' }, grid: { flexDirection: 'row', gap: 10 }, action: { flex: 1, minHeight: 138, marginBottom: 0 }, actionTitle: { fontFamily: 'PlayfairDisplay_700Bold', fontWeight: '700', fontSize: 16, marginTop: 16, marginBottom: 4 }, seasonRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 }, modalBackdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(31,22,22,.35)' }, modal: { borderTopLeftRadius: 26, borderTopRightRadius: 26, padding: 22, paddingBottom: 38 }, modalTitle: { fontFamily: 'PlayfairDisplay_700Bold', flex: 1, fontSize: 21, fontWeight: '700' }, aiButton: { padding: 13, borderRadius: 15, borderWidth: 1, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: 9 }, primaryButton: { padding: 15, borderRadius: 16, marginTop: 10 } });