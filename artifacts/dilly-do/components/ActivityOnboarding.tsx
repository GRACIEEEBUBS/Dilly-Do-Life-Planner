import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useMemo, useState } from 'react';
import { ImageSourcePropType, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { HomeModal as Modal } from '@/components/HomeExit';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DoodleScene } from '@/components/DoodleIllustration';
import { Field, VisualImage } from '@/components/ui';
import { useDillyDo } from '@/context/DillyDoContext';
import { useColors } from '@/hooks/useColors';

type Choice = { id: string; name: string; detail: string; doodle?: DoodleScene; image?: ImageSourcePropType };

type ActivityOnboardingProps = {
  visible?: boolean;
  initialSelected?: string[];
  mode?: 'onboarding' | 'edit';
  onSave?: (ids: string[]) => void;
  onClose?: () => void;
};

export function ActivityOnboarding({ visible, initialSelected, mode = 'onboarding', onSave, onClose }: ActivityOnboardingProps = {}) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { loading, onboardingComplete, hobbies, activities, chosenActivityIds, completeOnboarding } = useDillyDo();
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<string[]>(initialSelected ?? chosenActivityIds);
  const isEdit = mode === 'edit';
  const modalVisible = visible ?? (!loading && !onboardingComplete);
  const choices = useMemo<Choice[]>(() => [
    ...hobbies.map(item => ({ id: `hobby:${item.id}`, name: item.name, detail: `${item.time} · ${item.difficulty}`, doodle: item.doodle, image: item.image })),
    ...activities.map(item => ({ id: `activity:${item.id}`, name: item.name, detail: `${item.time} · ${item.category}`, doodle: item.doodle, image: item.image })),
  ], [hobbies, activities]);
  const visibleChoices = choices.filter(item => `${item.name} ${item.detail}`.toLowerCase().includes(query.trim().toLowerCase())).slice(0, query.trim() ? 80 : 36);
  const toggle = (id: string) => setSelected(current => current.includes(id) ? current.filter(item => item !== id) : [...current, id]);
  const save = () => {
    if (isEdit) onSave?.(selected);
    else completeOnboarding(selected);
  };

  useEffect(() => {
    if (modalVisible) setSelected(initialSelected ?? (isEdit ? chosenActivityIds : []));
  }, [modalVisible, initialSelected, isEdit, chosenActivityIds]);

  return <Modal visible={modalVisible} animationType="slide" onRequestClose={onClose}>
    <View style={[local.screen, { backgroundColor: colors.background, paddingTop: 16, paddingBottom: Math.max(insets.bottom, 22) }]}>
      {isEdit && <Pressable accessibilityLabel="Close activity choices" onPress={onClose} style={local.closeButton}><Ionicons name="close" size={25} color={colors.foreground} /></Pressable>}
      <Text style={[local.eyebrow, { color: colors.primary }]}>{isEdit ? 'YOUR INTERESTS' : 'WELCOME TO DILLY DO'}</Text>
      <Text style={[local.title, { color: colors.foreground }]}>{isEdit ? 'What would you like to explore now?' : 'What would you actually like to try?'}</Text>
      <Text style={[local.copy, { color: colors.mutedForeground }]}>{isEdit ? 'Update your interests anytime. These choices shape suggestions, but never add anything to your plan.' : 'Choose your own interests. Nothing will be added to your schedule unless you press an Add button later.'}</Text>
      <Field value={query} onChangeText={setQuery} placeholder="Search activities, hobbies, music, crafts…" />
      <View style={local.selectionRow}><Text style={{ color: colors.foreground, fontWeight: '800' }}>{selected.length} selected</Text><Text style={{ color: colors.mutedForeground, fontSize: 12 }}>Pick at least one</Text></View>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={local.grid} showsVerticalScrollIndicator={false}>
         {visibleChoices.map(item => {
          const active = selected.includes(item.id);
           return <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: active }} accessibilityLabel={`Choose ${item.name}`} key={item.id} onPress={() => toggle(item.id)} style={[local.choice, { backgroundColor: colors.card, borderColor: active ? colors.primary : colors.border }]}>
             <VisualImage source={item.image} doodle={item.doodle} accessibilityLabel={`${item.name} image`} style={local.thumb} />
             <View style={{ flex: 1, marginTop: 8 }}><Text numberOfLines={2} style={{ color: colors.foreground, fontFamily: 'PlayfairDisplay_700Bold', fontWeight: '900', lineHeight: 18 }}>{item.name}</Text><Text numberOfLines={1} style={{ color: colors.mutedForeground, fontFamily: 'PlayfairDisplay_400Regular', fontSize: 12, marginTop: 3 }}>{item.detail}</Text></View>
             <View style={local.choiceCheck}><Ionicons name={active ? 'checkmark-circle' : 'ellipse-outline'} size={24} color={active ? colors.primary : colors.mutedForeground} /></View>
          </Pressable>;
        })}
      </ScrollView>
      <Pressable disabled={!selected.length} onPress={save} style={[local.continueButton, { backgroundColor: colors.primary, opacity: selected.length ? 1 : .45 }]}>
        <Text style={{ color: colors.primaryForeground, fontWeight: '900', fontSize: 16 }}>{isEdit ? 'Update my choices' : 'Save my choices'}</Text>
      </Pressable>
    </View>
  </Modal>;
}

const local = StyleSheet.create({
  screen: { flex: 1, paddingHorizontal: 20 },
  closeButton: { alignSelf: 'flex-end', padding: 5, marginBottom: 2 },
  eyebrow: { fontFamily: 'PlayfairDisplay_600SemiBold', fontSize: 12, fontWeight: '900', letterSpacing: 1.3, marginTop: 8 },
  title: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 31, lineHeight: 36, fontWeight: '900', marginTop: 7 },
  copy: { fontFamily: 'PlayfairDisplay_400Regular', fontSize: 15, lineHeight: 21, marginTop: 9, marginBottom: 16 },
  selectionRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 9, paddingBottom: 16 },
  choice: { width: '100%', minHeight: 158, borderWidth: 1.5, borderRadius: 17, padding: 9, position: 'relative' },
  thumb: { width: '100%', height: 76, borderRadius: 12 },
  choiceCheck: { position: 'absolute', top: 10, right: 10, borderRadius: 14 },
  continueButton: { minHeight: 54, borderRadius: 17, alignItems: 'center', justifyContent: 'center', marginTop: 9 },
});