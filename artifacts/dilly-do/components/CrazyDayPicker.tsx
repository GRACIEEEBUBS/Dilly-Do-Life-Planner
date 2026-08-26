import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Activity, useDillyDo } from '@/context/DillyDoContext';
import { IconButton, VisualImage, styles } from '@/components/ui';
import { useColors } from '@/hooks/useColors';

export function CrazyDayPicker({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const colors = useColors();
  const { generateCrazyDay, addTask, today } = useDillyDo();
  const [suggestions, setSuggestions] = useState<Activity[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  useEffect(() => {
    if (visible) {
      setSuggestions(generateCrazyDay());
      setSelected([]);
    }
  }, [visible]);
  const toggle = (id: string) => setSelected(current => current.includes(id) ? current.filter(item => item !== id) : [...current, id]);
  const confirm = () => {
    suggestions.filter(item => selected.includes(item.id)).forEach((activity, index) => addTask({
      title: activity.name,
      date: today,
      time: ['11:00', '15:00', '18:30'][index] ?? 'Anytime',
      category: activity.category,
      priority: 'low',
      completed: false,
      notes: activity.description,
      doodle: activity.doodle,
    }));
    onClose();
  };
  return <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
    <View style={local.backdrop}><View style={[local.modal, { backgroundColor: colors.card }]}>
      <View style={styles.row}><View style={{ flex: 1 }}><Text style={[local.title, { color: colors.foreground }]}>Choose your Crazy Day</Text><Text style={{ color: colors.mutedForeground, marginTop: 4 }}>These are suggestions only. Pick the ones you want.</Text></View><IconButton name="close" onPress={onClose} /></View>
      {suggestions.map(item => {
        const active = selected.includes(item.id);
        return <Pressable key={item.id} onPress={() => toggle(item.id)} style={[local.suggestion, { borderColor: active ? colors.primary : colors.border, backgroundColor: colors.background }]}>
          <VisualImage doodle={item.doodle} style={local.thumb} />
          <View style={{ flex: 1, marginLeft: 10 }}><Text style={{ color: colors.foreground, fontWeight: '900' }}>{item.name}</Text><Text style={{ color: colors.mutedForeground, fontSize: 12, marginTop: 3 }}>{item.time} · {item.category}</Text></View>
          <Ionicons name={active ? 'checkmark-circle' : 'ellipse-outline'} size={23} color={active ? colors.primary : colors.mutedForeground} />
        </Pressable>;
      })}
      {!suggestions.length ? <View style={[local.empty, { backgroundColor: colors.background }]}><Ionicons name="heart-outline" size={24} color={colors.primary} /><Text style={{ color: colors.foreground, fontWeight: '900', marginTop: 8 }}>Choose your interests first</Text><Text style={{ color: colors.mutedForeground, textAlign: 'center', marginTop: 4 }}>Crazy Day only suggests activities you selected.</Text></View> : null}
      <Pressable disabled={!selected.length} onPress={confirm} style={[local.addButton, { backgroundColor: colors.primary, opacity: selected.length ? 1 : .45 }]}>
        <Text style={{ color: colors.primaryForeground, fontWeight: '900' }}>Add {selected.length || ''} selected {selected.length === 1 ? 'idea' : 'ideas'}</Text>
      </Pressable>
    </View></View>
  </Modal>;
}

const local = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(31,22,22,.38)' },
  modal: { borderTopLeftRadius: 26, borderTopRightRadius: 26, padding: 21, paddingBottom: 38 },
  title: { fontSize: 22, fontWeight: '900' },
  suggestion: { borderWidth: 1.5, borderRadius: 17, padding: 9, flexDirection: 'row', alignItems: 'center', marginTop: 11 },
  thumb: { width: 74, height: 54, borderRadius: 12 },
  addButton: { minHeight: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center', marginTop: 15 },
  empty: { borderRadius: 17, padding: 18, alignItems: 'center', marginTop: 13 },
});