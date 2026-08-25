import { Ionicons } from '@expo/vector-icons';
import React, { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useColors } from '@/hooks/useColors';

export function Screen({ children, scroll = true }: { children: ReactNode; scroll?: boolean }) {
  const colors = useColors();
  const Body = scroll ? ScrollView : View;
  return <Body style={[styles.screen, { backgroundColor: colors.background }]} contentContainerStyle={scroll ? styles.content : undefined} showsVerticalScrollIndicator={false}>{children}</Body>;
}
export function Header({ eyebrow, title, action, onAction }: { eyebrow?: string; title: string; action?: string; onAction?: () => void }) {
  const colors = useColors();
  return <View style={styles.header}><View><Text style={[styles.eyebrow, { color: colors.primary }]}>{eyebrow?.toUpperCase()}</Text><Text style={[styles.title, { color: colors.foreground }]}>{title}</Text></View>{action && <Pressable onPress={onAction} style={styles.headerAction}><Text style={{ color: colors.primary, fontWeight: '700' }}>{action}</Text></Pressable>}</View>;
}
export function Card({ children, style, onPress }: { children: ReactNode; style?: object; onPress?: () => void }) {
  const colors = useColors();
  return <Pressable onPress={onPress} disabled={!onPress} style={({ pressed }) => [styles.card, { backgroundColor: colors.card, borderColor: colors.border, opacity: pressed ? .82 : 1 }, style]}>{children}</Pressable>;
}
export function IconButton({ name, onPress, color, size = 22 }: { name: keyof typeof Ionicons.glyphMap; onPress: () => void; color?: string; size?: number }) {
  const colors = useColors();
  return <Pressable onPress={onPress} hitSlop={10} style={({ pressed }) => ({ opacity: pressed ? .55 : 1 })}><Ionicons name={name} size={size} color={color ?? colors.foreground} /></Pressable>;
}
export function Field({ value, onChangeText, placeholder, multiline = false }: { value: string; onChangeText: (v: string) => void; placeholder: string; multiline?: boolean }) {
  const colors = useColors();
  return <TextInput value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor={colors.mutedForeground} multiline={multiline} style={[styles.field, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.card }, multiline && { minHeight: 96, textAlignVertical: 'top' }]} />;
}
export function Pill({ children, active = false }: { children: ReactNode; active?: boolean }) {
  const colors = useColors();
  return <View style={[styles.pill, { backgroundColor: active ? colors.accent : colors.secondary }]}><Text style={{ color: active ? colors.accentForeground : colors.secondaryForeground, fontSize: 12, fontWeight: '600' }}>{children}</Text></View>;
}
export const styles = StyleSheet.create({
  screen: { flex: 1 }, content: { padding: 20, paddingBottom: 110 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 22, paddingTop: 8 },
  eyebrow: { fontSize: 12, letterSpacing: 1.4, fontWeight: '700', marginBottom: 6 }, title: { fontSize: 32, lineHeight: 37, fontWeight: '700', letterSpacing: -.7 }, headerAction: { paddingBottom: 4 },
  card: { borderRadius: 22, borderWidth: 1, padding: 17, marginBottom: 13, shadowColor: '#4b3535', shadowOpacity: .06, shadowRadius: 12, shadowOffset: { width: 0, height: 5 }, elevation: 2 },
  row: { flexDirection: 'row', alignItems: 'center' }, pill: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 20, alignSelf: 'flex-start' }, field: { borderWidth: 1, borderRadius: 16, paddingHorizontal: 15, paddingVertical: 13, fontSize: 16, marginBottom: 12 },
});