import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { HomeModal as Modal } from '@/components/HomeExit';
import { useDillyDo } from '@/context/DillyDoContext';
import { Field, IconButton, VisualImage, styles } from '@/components/ui';
import { useColors } from '@/hooks/useColors';
import { localDateKey } from '@/data/dateKeys';
import { ProFeatureGate } from '@/components/ProFeatureGate';
import { crazyDayKinds, CrazyDayKind, splitDayGoals } from '@/data/crazyDay';
import { useSubscription } from '@/lib/revenuecat';

const preferredSlots = [
  { label: 'Morning', time: '08:30', endTime: '09:30' },
  { label: 'Morning', time: '10:30', endTime: '11:30' },
  { label: 'Extra', time: '13:00', endTime: '14:00' },
  { label: 'Extra', time: '15:30', endTime: '16:30' },
  { label: 'Evening', time: '18:30', endTime: '19:30' },
  { label: 'Evening', time: '20:00', endTime: '21:00' },
] as const;
const parseDate = (value: string) => new Date(`${value}T12:00:00`);
const toMinutes = (time?: string) => {
  if (!time || !/^\d{1,2}:\d{2}$/.test(time)) return null;
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
};
const formatTime = (minutes: number) => `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
const windows = {
  Morning: { start: 7 * 60, end: 12 * 60 + 30 },
  Extra: { start: 12 * 60 + 30, end: 18 * 60 },
  Evening: { start: 18 * 60, end: 23 * 60 },
};

export function CrazyDayPicker({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const colors = useColors();
  const router = useRouter();
  const { generateCrazyDay, addTask, tasks, today } = useDillyDo();
  const { verifyFeatureAccess } = useSubscription();
  const [selectedDate, setSelectedDate] = useState(today);
  const [kind, setKind] = useState<CrazyDayKind | null>(null);
  const [goals, setGoals] = useState('');
  const [planReady, setPlanReady] = useState(false);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    if (visible) {
      setSelectedDate(today);
      setKind(null);
      setGoals('');
      setPlanReady(false);
      setError('');
      setAdding(false);
    }
  }, [today, visible]);
  const dates = useMemo(() => Array.from({ length: 7 }, (_, index) => {
    const next = parseDate(today);
    next.setDate(next.getDate() + index);
    return localDateKey(next);
  }), [today]);
  const suggestions = useMemo(() => kind ? generateCrazyDay(selectedDate, { kind, goals }) : [], [generateCrazyDay, selectedDate, kind, goals]);
  const goalCount = splitDayGoals(goals).length;
  const canBuild = Boolean(kind && goalCount > 0 && goalCount <= 6);
  const existingTasks = tasks.filter(task => task.date === selectedDate);
  const schedule = useMemo(() => {
    const occupied = existingTasks.flatMap(task => {
      const start = toMinutes(task.time);
      if (start === null) return [];
      const parsedEnd = toMinutes(task.endTime);
      return [{ start, end: parsedEnd !== null && parsedEnd > start ? parsedEnd : start + 60 }];
    });
    const slotIndexes = suggestions.length <= 3 ? [0, 2, 4] : suggestions.length === 4 ? [0, 2, 4, 5] : suggestions.length === 5 ? [0, 1, 2, 4, 5] : [0, 1, 2, 3, 4, 5];
    return suggestions.map((activity, index) => {
      const preferred = preferredSlots[slotIndexes[index]];
      if (!preferred) return null;
      const window = windows[preferred.label];
      const preferredStart = toMinutes(preferred.time) ?? window.start;
      const candidates = [preferredStart, ...Array.from({ length: Math.floor((window.end - window.start - 60) / 15) + 1 }, (_, candidateIndex) => window.start + candidateIndex * 15)];
      const start = candidates.find(candidate => candidate + 60 <= window.end && !occupied.some(block => candidate < block.end && candidate + 60 > block.start));
      if (start === undefined) return null;
      const slot = { label: preferred.label, time: formatTime(start), endTime: formatTime(start + 60) };
      occupied.push({ start, end: start + 60 });
      return { activity, slot };
    }).filter((item): item is { activity: typeof suggestions[number]; slot: { label: typeof preferredSlots[number]['label']; time: string; endTime: string } } => Boolean(item));
  }, [existingTasks, suggestions]);
  const existingCount = existingTasks.length;
   const confirm = async () => {
    if (adding || !planReady || !canBuild || schedule.length !== suggestions.length || !schedule.length) return;
    setAdding(true);
    setError('');
    try {
      if (!(await verifyFeatureAccess())) {
        setError('We could not verify Pro access. Check your connection or restore your subscription from Dilly Do Pro.');
        return;
      }
    schedule.forEach(({ activity, slot }, index) => {
      addTask({
      title: activity.name,
       date: selectedDate,
       time: slot.time,
       endTime: slot.endTime,
      category: activity.category,
       priority: index === 0 ? 'medium' : 'low',
      completed: false,
        notes: `${activity.description}\n\nCrazy Day · ${kind} · ${slot.label}. This stays fully editable in your plan.`,
        icon: activity.icon,
        sourceType: activity.id.startsWith('crazy-goal-') ? 'custom' : 'catalog',
       image: activity.image,
       doodle: activity.image ? undefined : activity.doodle,
     });
    });
    onClose();
    router.push({ pathname: '/plan', params: { date: selectedDate } });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Your day could not be added. Please try again.');
    } finally {
      setAdding(false);
    }
  };
  return <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
    <View style={local.backdrop}><View style={[local.modal, { backgroundColor: colors.card }]}>
      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
       <ProFeatureGate feature="Crazy Day" embedded onUpgrade={onClose}>
        <View style={styles.row}><View style={{ flex: 1 }}><Text style={[local.title, { color: colors.foreground }]}>Your kind of Crazy Day</Text><Text style={{ color: colors.mutedForeground, marginTop: 4, lineHeight: 19 }}>Answer two questions and we’ll build a day around you.</Text></View><IconButton name="close" onPress={onClose} /></View>
        <Text style={[local.eyebrow, { color: colors.primary }]}>PICK A DAY</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={local.dateStrip}>
          {dates.map(date => {
            const selected = date === selectedDate;
            const value = parseDate(date);
            return <Pressable key={date} onPress={() => setSelectedDate(date)} accessibilityRole="button" accessibilityState={{ selected }} style={[local.date, { backgroundColor: selected ? colors.primary : colors.background, borderColor: selected ? colors.primary : colors.border }]}>
              <Text style={{ color: selected ? colors.primaryForeground : colors.mutedForeground, fontSize: 10, fontWeight: '900' }}>{date === today ? 'TODAY' : value.toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase()}</Text>
              <Text style={{ color: selected ? colors.primaryForeground : colors.foreground, fontSize: 19, fontWeight: '900', marginTop: 4 }}>{value.getDate()}</Text>
            </Pressable>;
          })}
        </ScrollView>
        {!planReady ? <>
          <Text style={[local.question, { color: colors.foreground }]}>What kind of day is it?</Text>
          <View style={local.kindChoices}>{crazyDayKinds.map(option => <Pressable key={option.value} accessibilityRole="radio" accessibilityState={{ checked: kind === option.value }} onPress={() => setKind(option.value)} style={[local.kindChoice, { backgroundColor: kind === option.value ? colors.primary : colors.background, borderColor: kind === option.value ? colors.primary : colors.border }]}><Text style={{ color: kind === option.value ? colors.primaryForeground : colors.foreground, fontWeight: '800' }}>{option.label}</Text></Pressable>)}</View>
          <Text style={[local.question, { color: colors.foreground }]}>What do you want to get done today?</Text>
          <Field value={goals} onChangeText={value => setGoals(value.slice(0, 600))} placeholder="For example: finish homework, tidy my room, go for a walk" multiline accessibilityLabel="What do you want to get done today?" />
          <Text style={{ color: colors.mutedForeground, fontSize: 12, lineHeight: 18 }}>Separate your goals with commas or new lines (up to six). We’ll schedule these first and add ideas to suit your day.</Text>
          {goalCount > 6 ? <Text accessibilityRole="alert" style={{ color: colors.foreground, marginTop: 8 }}>Please choose up to six goals so they can fit into one day.</Text> : null}
          <Pressable accessibilityRole="button" disabled={!canBuild} onPress={() => setPlanReady(true)} style={[local.addButton, { backgroundColor: colors.primary, opacity: canBuild ? 1 : .45 }]}><Text style={{ color: colors.primaryForeground, fontWeight: '900' }}>Build my day</Text></Pressable>
        </> : <>
        <View style={[local.summary, { backgroundColor: colors.secondary }]}>
          <Ionicons name="sparkles" size={22} color={colors.primary} />
          <View style={{ flex: 1, marginLeft: 10 }}><Text style={{ color: colors.foreground, fontWeight: '900' }}>{suggestions.length} things for your {crazyDayKinds.find(option => option.value === kind)?.label.toLowerCase()} day</Text><Text style={{ color: colors.mutedForeground, marginTop: 3, lineHeight: 18 }}>Your goals come first. Slower days have more free time; fun-packed days have more activities. Everything stays editable.</Text></View>
        </View>
        {existingCount > 0 ? <Text style={{ color: colors.mutedForeground, marginTop: 11, lineHeight: 18 }}>You already have {existingCount} {existingCount === 1 ? 'thing' : 'things'} on this date. Crazy Day will add around them, not replace them.</Text> : null}
        {schedule.map(({ activity, slot }) => {
          return <View key={`${selectedDate}-${activity.id}`} style={[local.suggestion, { borderColor: colors.border, backgroundColor: colors.background }]}>
            <VisualImage source={activity.image} doodle={activity.doodle} style={local.thumb} icon={activity.icon as keyof typeof Ionicons.glyphMap} />
            <View style={{ flex: 1, marginLeft: 10 }}><Text style={{ color: colors.primary, fontSize: 11, fontWeight: '900' }}>{slot.label.toUpperCase()} · {slot.time}</Text><Text style={{ color: colors.foreground, fontWeight: '900', marginTop: 3 }}>{activity.name}</Text><Text numberOfLines={1} style={{ color: colors.mutedForeground, fontSize: 12, marginTop: 3 }}>{activity.category}</Text></View>
          </View>;
        })}
        {schedule.length !== suggestions.length ? <View style={[local.empty, { backgroundColor: colors.background }]}><Ionicons name="time-outline" size={24} color={colors.primary} /><Text style={{ color: colors.foreground, fontWeight: '900', marginTop: 8 }}>This day is already very full</Text><Text style={{ color: colors.mutedForeground, textAlign: 'center', marginTop: 4 }}>Choose another date or move a timed task so the full plan can fit without overlapping.</Text></View> : null}
        {error ? <Text accessibilityRole="alert" style={{ color: colors.foreground, marginTop: 12 }}>{error}</Text> : null}
        <Pressable accessibilityRole="button" disabled={adding || !schedule.length || schedule.length !== suggestions.length} onPress={() => { void confirm(); }} style={[local.addButton, { backgroundColor: colors.primary, opacity: !adding && schedule.length === suggestions.length ? 1 : .45 }]}>
          <Text style={{ color: colors.primaryForeground, fontWeight: '900' }}>{adding ? 'Adding your day…' : 'Add this day to my plan'}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" disabled={adding} onPress={() => setPlanReady(false)} style={{ padding: 16 }}><Text style={{ color: colors.primary, textAlign: 'center', fontWeight: '800' }}>Change my answers</Text></Pressable>
        </>}
       </ProFeatureGate>
      </ScrollView>
    </View></View>
  </Modal>;
}

const local = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(31,22,22,.38)' },
  modal: { maxHeight: '92%', borderTopLeftRadius: 26, borderTopRightRadius: 26, padding: 21, paddingBottom: 30 },
  title: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 22, fontWeight: '900' },
  eyebrow: { fontSize: 11, fontWeight: '900', letterSpacing: 1.1, marginTop: 18 },
  dateStrip: { gap: 8, paddingVertical: 11 },
  date: { minWidth: 58, minHeight: 62, borderWidth: 1, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  summary: { padding: 13, borderRadius: 17, flexDirection: 'row', alignItems: 'center', marginBottom: 2 },
  suggestion: { borderWidth: 1.5, borderRadius: 17, padding: 9, flexDirection: 'row', alignItems: 'center', marginTop: 11 },
  thumb: { width: 74, height: 54, borderRadius: 12 },
  addButton: { minHeight: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center', marginTop: 15 },
  empty: { borderRadius: 17, padding: 18, alignItems: 'center', marginTop: 13 },
  question: { fontSize: 17, fontWeight: '800', marginTop: 18, marginBottom: 10 },
  kindChoices: { flexDirection: 'row', flexWrap: 'wrap', gap: 9, marginBottom: 8 },
  kindChoice: { minHeight: 44, paddingHorizontal: 16, paddingVertical: 12, borderWidth: 1, borderRadius: 22 },
});