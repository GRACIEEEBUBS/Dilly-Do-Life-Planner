import { Ionicons } from '@expo/vector-icons';
import { Stack, useRouter } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useDillyDo, Routine } from '@/context/DillyDoContext';
import { Card, Field, Header, IconButton, Pill, Screen, styles } from '@/components/ui';
import { useColors } from '@/hooks/useColors';
import { confirmAction } from '@/components/confirmAction';
import { ProFeatureGate } from '@/components/ProFeatureGate';
import { TEMPORARY_FREE_ACCESS } from '@/config/access';

const pad = (value: number) => String(value).padStart(2, '0');
const readableSeconds = (seconds: number) => `${pad(Math.floor(seconds / 60))}:${pad(seconds % 60)}`;

export default function FocusAndRoutineScreen() {
  return <ProFeatureGate feature="Morning Focus"><FocusAndRoutine /></ProFeatureGate>;
}

function FocusAndRoutine() {
  const colors = useColors();
  const router = useRouter();
  const {
    routines, focusSettings, addRoutine, updateRoutine, deleteRoutine, addRoutineStep, toggleRoutineStep, setFocusSettings,
    scheduleRoutineReminder, cancelRoutineReminder, notificationSupported,
  } = useDillyDo();
  const [activeRoutineId, setActiveRoutineId] = useState(routines[0]?.id ?? '');
  const [newRoutine, setNewRoutine] = useState('');
  const [newWakeTime, setNewWakeTime] = useState('07:30');
  const [newStep, setNewStep] = useState('');
  const [newStepTime, setNewStepTime] = useState('07:45');
  const [minutes, setMinutes] = useState(5);
  const [running, setRunning] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(focusSettings.minutes * 60);

  const active = routines.find(routine => routine.id === activeRoutineId) ?? routines[0];
  const completed = active?.steps.filter(step => step.completed).length ?? 0;
  const totalMinutes = active?.steps.reduce((total, step) => total + step.minutes, 0) ?? 0;
  const progress = active?.steps.length ? Math.round((completed / active.steps.length) * 100) : 0;
  const validWakeTime = /^\d{2}:\d{2}$/.test(newWakeTime) && Number(newWakeTime.slice(0, 2)) < 24 && Number(newWakeTime.slice(3)) < 60;
  const canCreateRoutine = Boolean(newRoutine.trim() && validWakeTime);
  const validStepTime = /^\d{2}:\d{2}$/.test(newStepTime) && Number(newStepTime.slice(0, 2)) < 24 && Number(newStepTime.slice(3)) < 60;
  const canAddStep = Boolean(newStep.trim() && validStepTime);
  const stepTimeError = newStepTime.length > 0 && !validStepTime;

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => {
      setSecondsLeft(current => {
        if (current <= 1) {
          setRunning(false);
          return 0;
        }
        return current - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [running]);

  const createRoutine = () => {
    if (!newRoutine.trim()) return;
    const routineId = addRoutine(newRoutine.trim(), newWakeTime);
    setNewRoutine('');
    setActiveRoutineId(routineId);
    setNewStepTime(newWakeTime);
  };

  const toggleReminder = async (routine: Routine) => {
    const next = { ...routine, reminder: !routine.reminder };
    updateRoutine(routine.id, { reminder: next.reminder });
    if (next.reminder) {
      const scheduled = await scheduleRoutineReminder(next);
      if (!scheduled) Alert.alert('Reminder not scheduled', notificationSupported ? 'Choose a future wake time and allow notifications when prompted.' : 'Morning reminders need the Dilly Do app on an iPhone or Android device.');
    } else {
      await cancelRoutineReminder(routine);
    }
  };

  const startFocus = () => {
    const duration = focusSettings.minutes * 60;
    setSecondsLeft(duration);
    setRunning(true);
  };
  const removeRoutine = async (routine: Routine) => {
    await cancelRoutineReminder(routine);
    deleteRoutine(routine.id);
    setActiveRoutineId(routines.find(item => item.id !== routine.id)?.id ?? '');
  };

  const focusLabel = useMemo(() => running ? 'Pause focus' : secondsLeft > 0 && secondsLeft !== focusSettings.minutes * 60 ? 'Resume focus' : 'Start focus', [running, secondsLeft, focusSettings.minutes]);

  return (
    <Screen>
      <Stack.Screen options={{ headerShown: false }} />
      <Header eyebrow={TEMPORARY_FREE_ACCESS ? 'MORNING FOCUS · FREE FOR NOW' : 'MORNING FOCUS · PRO'} title="Begin without the rush." action="Exit" onAction={() => router.replace('/')} />

      <Card style={{ backgroundColor: colors.accent, borderColor: colors.accent }}>
        <View style={styles.row}><View style={[local.focusIcon, { backgroundColor: colors.card }]}><Ionicons name="leaf-outline" size={25} color={colors.primary} /></View><View style={{ flex: 1, marginLeft: 12 }}><Text style={[local.title, { color: colors.foreground }]}>Peaceful Focus</Text><Text style={{ color: colors.mutedForeground, lineHeight: 20 }}>A quiet in-app timer for one small, intentional block.</Text></View></View>
        <View style={local.timeRow}><Text style={[local.timer, { color: colors.foreground }]}>{readableSeconds(secondsLeft)}</Text><Pill>{focusSettings.minutes} min</Pill></View>
        <View style={local.durationRow}>{[10, 25, 45].map(value => <Pressable key={value} onPress={() => { setFocusSettings({ minutes: value }); setSecondsLeft(value * 60); setRunning(false); }} style={[local.duration, { backgroundColor: focusSettings.minutes === value ? colors.primary : colors.card }]}><Text style={{ color: focusSettings.minutes === value ? colors.primaryForeground : colors.foreground, fontWeight: '800' }}>{value} min</Text></Pressable>)}</View>
        <Pressable onPress={() => setRunning(current => current ? false : (secondsLeft > 0 ? true : (startFocus(), true)))} style={[local.focusButton, { backgroundColor: colors.primary }]}><Ionicons name={running ? 'pause' : 'play'} color={colors.primaryForeground} size={18} /><Text style={{ color: colors.primaryForeground, fontWeight: '900', marginLeft: 8 }}>{focusLabel}</Text></Pressable>
        {!running && secondsLeft === 0 && <Pressable onPress={startFocus}><Text style={{ color: colors.primary, textAlign: 'center', marginTop: 12, fontWeight: '800' }}>Start another session</Text></Pressable>}
      </Card>
      <Text style={{ color: colors.mutedForeground, lineHeight: 19, fontSize: 12, marginHorizontal: 5, marginBottom: 17 }}>Peaceful Focus keeps this screen calm and times your session. It cannot block other apps or change device Do Not Disturb settings.</Text>

      <View style={local.sectionRow}><Text style={[local.heading, { color: colors.foreground }]}>Your morning routines</Text><Pill>{routines.length}</Pill></View>
      {routines.map(routine => <Pressable key={routine.id} onPress={() => setActiveRoutineId(routine.id)} style={[local.routinePicker, { backgroundColor: routine.id === active?.id ? colors.secondary : colors.card, borderColor: routine.id === active?.id ? colors.primary : colors.border }]}><View style={{ flex: 1 }}><Text style={{ color: colors.foreground, fontWeight: '900' }}>{routine.name}</Text><Text style={{ color: colors.mutedForeground, marginTop: 3 }}>{routine.wakeTime} · {routine.steps.length} steps</Text></View><Ionicons name={routine.id === active?.id ? 'checkmark-circle' : 'chevron-forward'} size={21} color={routine.id === active?.id ? colors.primary : colors.mutedForeground} /></Pressable>)}

      <Card>
        <Text style={[local.title, { color: colors.foreground }]}>Build a new routine</Text>
        <Text style={{ color: colors.mutedForeground, marginTop: 4, marginBottom: 12 }}>Give it a name and a wake time. Steps can be added right after.</Text>
        <Field value={newRoutine} onChangeText={setNewRoutine} placeholder="Routine name" />
        <Field value={newWakeTime} onChangeText={setNewWakeTime} placeholder="Wake time · 07:30" />
        <Pressable disabled={!canCreateRoutine} onPress={createRoutine} style={[local.addButton, { backgroundColor: colors.primary, opacity: canCreateRoutine ? 1 : 0.45 }]}><Text style={{ color: colors.primaryForeground, fontWeight: '900', textAlign: 'center' }}>Create routine</Text></Pressable>
      </Card>

      {active ? <Card style={{ borderColor: colors.primary }}>
        <View style={styles.row}><View style={{ flex: 1 }}><Text style={[local.title, { color: colors.foreground }]}>{active.name}</Text><Text style={{ color: colors.mutedForeground, marginTop: 3 }}>{completed}/{active.steps.length} complete · about {totalMinutes} min</Text></View><IconButton name="trash-outline" color={colors.mutedForeground} onPress={() => confirmAction('Delete routine?', `"${active.name}" and its steps will be removed.`, () => removeRoutine(active))} /></View>
        <View style={[local.progressTrack, { backgroundColor: colors.muted }]}><View style={[local.progressFill, { width: `${progress}%`, backgroundColor: colors.primary }]} /></View>
        <Field value={active.name} onChangeText={name => updateRoutine(active.id, { name })} placeholder="Routine name" />
        <Field value={active.wakeTime} onChangeText={wakeTime => updateRoutine(active.id, { wakeTime })} placeholder="Wake time · 07:30" />
        <Pressable onPress={() => { void toggleReminder(active); }} style={[local.reminderRow, { borderColor: colors.border }]}><Ionicons name={active.reminder ? 'notifications' : 'notifications-outline'} size={20} color={active.reminder ? colors.primary : colors.mutedForeground} /><View style={{ flex: 1, marginLeft: 10 }}><Text style={{ color: colors.foreground, fontWeight: '800' }}>{active.reminder ? 'Morning reminder on' : 'Turn on morning reminder'}</Text><Text style={{ color: colors.mutedForeground, fontSize: 12, marginTop: 2 }}>{notificationSupported ? 'We will ask only when you enable it, then remind you when it is time to move on to each timed step.' : 'On iPhone or Android, reminders can let you know when it is time to move on to each timed step.'}</Text></View></Pressable>
        <Text style={[local.stepHeading, { color: colors.foreground }]}>Steps</Text>
         {active.steps.length === 0 ? <Text style={{ color: colors.mutedForeground }}>Add the first tiny step that makes mornings kinder.</Text> : active.steps.map(step => <Pressable key={step.id} accessibilityRole="checkbox" accessibilityState={{ checked: step.completed }} accessibilityLabel={step.title} onPress={() => toggleRoutineStep(active.id, step.id)} style={[local.step, { borderColor: colors.border }]}><View style={[local.stepTime, { backgroundColor: colors.secondary }]}><Ionicons name="time-outline" size={15} color={colors.primary} /><Text style={{ color: colors.primary, fontSize: 11, fontWeight: '900', marginTop: 2 }}>{step.time ?? '—:—'}</Text></View><View style={{ flex: 1, marginLeft: 11 }}><Text style={{ color: step.completed ? colors.mutedForeground : colors.foreground, textDecorationLine: step.completed ? 'line-through' : 'none', fontWeight: '700' }}>{step.title}</Text><Text style={{ color: colors.mutedForeground, fontSize: 12, marginTop: 2 }}>{step.minutes} min</Text></View><Ionicons name={step.completed ? 'checkmark-circle' : 'ellipse-outline'} size={21} color={step.completed ? colors.primary : colors.mutedForeground} /></Pressable>)}
         {active.steps.length > 0 && completed > 0 ? <Pressable accessibilityRole="button" onPress={() => updateRoutine(active.id, { steps: active.steps.map(step => ({ ...step, completed: false })) })} style={{ paddingVertical: 13 }}><Text style={{ color: colors.primary, fontWeight: '800' }}>Reset checkmarks for a new morning</Text></Pressable> : null}
         <Text style={{ color: colors.mutedForeground, fontSize: 12, marginTop: 14, marginBottom: 7 }}>Add a step to your little timeline</Text>
         <View style={local.stepInputs}><View style={{ flex: 1 }}><Field value={newStep} onChangeText={setNewStep} placeholder="A gentle next step" /></View><View style={local.timeInput}><Field value={newStepTime} onChangeText={setNewStepTime} placeholder="07:45" /></View></View>
         {stepTimeError ? <Text style={[local.timeError, { color: colors.primary }]}>Use a valid time like 07:45</Text> : null}
         <View style={local.stepAdd}><View style={local.minuteControl}><IconButton name="remove" size={18} onPress={() => setMinutes(value => Math.max(1, value - 1))} color={colors.primary} /><Text style={{ color: colors.foreground, fontWeight: '800' }}>{minutes} min</Text><IconButton name="add" size={18} onPress={() => setMinutes(value => Math.min(60, value + 1))} color={colors.primary} /></View><Pressable disabled={!canAddStep} onPress={() => { if (newStep.trim() && validStepTime) { addRoutineStep(active.id, newStep.trim(), minutes, newStepTime); setNewStep(''); } }} style={[local.stepButton, { backgroundColor: colors.primary, opacity: canAddStep ? 1 : 0.45 }]}><Text style={{ color: colors.primaryForeground, fontWeight: '900' }}>Add to list</Text></Pressable></View>
      </Card> : null}
    </Screen>
  );
}

const local = StyleSheet.create({
  focusIcon: { height: 48, width: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 18, fontWeight: '900' },
  heading: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 21, fontWeight: '900' },
  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  timeRow: { marginTop: 22, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  timer: { fontSize: 46, fontWeight: '900', letterSpacing: -1.5 },
  durationRow: { flexDirection: 'row', gap: 8, marginTop: 15 },
  duration: { flex: 1, borderRadius: 13, paddingVertical: 10, alignItems: 'center' },
  focusButton: { marginTop: 14, padding: 15, borderRadius: 15, flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  routinePicker: { borderWidth: 1, borderRadius: 17, padding: 15, marginBottom: 9, flexDirection: 'row', alignItems: 'center' },
  addButton: { padding: 14, borderRadius: 14 },
  progressTrack: { height: 7, borderRadius: 7, overflow: 'hidden', marginTop: 16, marginBottom: 10 },
  progressFill: { height: 7, borderRadius: 7 },
  reminderRow: { borderWidth: 1, borderRadius: 15, padding: 12, flexDirection: 'row', alignItems: 'center', marginTop: 2 },
  stepHeading: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 15, fontWeight: '900', marginTop: 18, marginBottom: 4 },
  step: { paddingVertical: 11, borderBottomWidth: 1, flexDirection: 'row', alignItems: 'center' },
  stepTime: { width: 54, minHeight: 43, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  stepInputs: { flexDirection: 'row', gap: 9 },
  timeInput: { width: 92 },
  timeError: { fontSize: 12, fontWeight: '800', marginTop: -5, marginBottom: 8 },
  stepAdd: { flexDirection: 'row', gap: 9, alignItems: 'center' },
  minuteControl: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  stepButton: { paddingHorizontal: 13, paddingVertical: 12, borderRadius: 13 },
});