import { Ionicons } from '@expo/vector-icons';
import Animated, { useReducedMotion, useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import React, { ReactNode, useState } from 'react';
import { AccessibilityState, Image, ImageSourcePropType, ImageStyle, Platform, Pressable, ScrollView, StyleProp, StyleSheet, Text, TextInput, View, ViewStyle } from 'react-native';
import { useColors } from '@/hooks/useColors';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DoodleIllustration, DoodleScene } from '@/components/DoodleIllustration';
import { useDillyDoTheme } from '@/context/DillyDoContext';
import { freeThemes, proThemes } from '@/data/proPack';
import { getAutoSeason } from '@/constants/colors';
import { PatternFill } from '@/components/PatternFill';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
export function Screen({ children, scroll = true, wallpaperOverride }: { children: ReactNode; scroll?: boolean; wallpaperOverride?: 'stripes' }) {
  const colors = useColors();
  const { theme } = useDillyDoTheme();
  const selectedTheme = [...freeThemes, ...proThemes].find(item => item.id === (theme === 'auto' ? getAutoSeason() : theme));
  const wallpaper = wallpaperOverride ?? (selectedTheme?.pattern?.right !== 'solid' ? selectedTheme?.pattern?.right : selectedTheme?.pattern?.left);
  const insets = useSafeAreaInsets();
  const Body = scroll ? ScrollView : View;
  const bottomPadding = Platform.OS === 'web' ? 128 : 104 + insets.bottom;
  return <View style={[styles.screen, { backgroundColor: colors.background }]}>
    {wallpaper && wallpaper !== 'solid' ? <View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: .23 }]}><PatternFill kind={wallpaper} base={colors.background} colour={colors.secondary} /></View> : null}
    <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[styles.seasonalMark, { backgroundColor: colors.secondary }]}><Ionicons name={colors.seasonalIcon as keyof typeof Ionicons.glyphMap} size={15} color={colors.primary} /></View>
    <Body style={[styles.screen, { backgroundColor: 'transparent' }]} contentContainerStyle={scroll ? [styles.content, { paddingBottom: bottomPadding }] : undefined} showsVerticalScrollIndicator={false}>{children}</Body>
  </View>;
}
export function Header({ eyebrow, title, action, onAction }: { eyebrow?: string; title: string; action?: string; onAction?: () => void }) {
  const colors = useColors();
  return <View style={styles.header}><View style={styles.headerCopy}><Text style={[styles.eyebrow, { color: colors.primary }]}>{eyebrow?.toUpperCase()}</Text><Text style={[styles.title, { color: colors.foreground }]}>{title}</Text></View>{action && onAction ? <BubbleButton onPress={onAction} style={styles.headerAction}><Text style={{ color: colors.primary, fontWeight: '700' }}>{action}</Text></BubbleButton> : null}</View>;
}
export function Card({ children, style, onPress }: { children: ReactNode; style?: object; onPress?: () => void }) {
  const colors = useColors();
  const cardStyle = [styles.card, { backgroundColor: colors.card, borderColor: colors.border }, style];
  return onPress ? <BubbleButton onPress={onPress} style={cardStyle}>{children}</BubbleButton> : <View style={cardStyle}>{children}</View>;
}
export function IconButton({ name, onPress, color, size = 22, disabled = false, accessibilityLabel }: { name: keyof typeof Ionicons.glyphMap; onPress: () => void; color?: string; size?: number; disabled?: boolean; accessibilityLabel?: string }) {
  const colors = useColors();
  const fallbackLabel = name.replace(/-outline$/, '').replace(/-/g, ' ');
  return <BubbleButton onPress={onPress} hitSlop={10} disabled={disabled} accessibilityLabel={accessibilityLabel ?? fallbackLabel} accessibilityState={{ disabled }} style={styles.iconButton}><Ionicons name={name} size={size} color={color ?? colors.foreground} /></BubbleButton>;
}
export function BubbleButton({ children, onPress, style, hitSlop, disabled, accessibilityLabel, accessibilityState }: { children: ReactNode; onPress?: () => void; style?: StyleProp<ViewStyle>; hitSlop?: number; disabled?: boolean; accessibilityLabel?: string; accessibilityState?: AccessibilityState }) {
  const scale = useSharedValue(1);
  const reduceMotion = useReducedMotion();
  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const handlePress = () => {
    if (!reduceMotion && !disabled) scale.value = withSequence(withTiming(1.05, { duration: 100 }), withTiming(1, { duration: 180 }));
    onPress?.();
  };
  return <AnimatedPressable accessibilityRole="button" accessibilityLabel={accessibilityLabel} accessibilityState={accessibilityState} disabled={disabled} onPress={handlePress} hitSlop={hitSlop} style={[style, animatedStyle]}>{children}</AnimatedPressable>;
}
export function VisualImage({ source, doodle, style, icon = 'sparkles-outline', accessibilityLabel }: { source?: ImageSourcePropType; doodle?: DoodleScene; style?: StyleProp<ImageStyle>; icon?: keyof typeof Ionicons.glyphMap; accessibilityLabel?: string }) {
  const colors = useColors();
  const [failed, setFailed] = useState(false);
  if (source && !failed) return <Image source={source} onError={() => setFailed(true)} style={style} resizeMode="cover" accessibilityLabel={accessibilityLabel} />;
  if (doodle) return <DoodleIllustration scene={doodle} style={style as StyleProp<ViewStyle>} />;
  return <View style={[style, { backgroundColor: colors.secondary, alignItems: 'center', justifyContent: 'center' }]}><Ionicons name={icon} size={32} color={colors.primary} /></View>;
}
export function Field({ value, onChangeText, placeholder, multiline = false, accessibilityLabel }: { value: string; onChangeText: (v: string) => void; placeholder: string; multiline?: boolean; accessibilityLabel?: string }) {
  const colors = useColors();
  return <TextInput accessibilityLabel={accessibilityLabel ?? placeholder} value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor={colors.mutedForeground} multiline={multiline} style={[styles.field, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.card }, multiline && { minHeight: 96, textAlignVertical: 'top' }]} />;
}
export function Pill({ children, active = false }: { children: ReactNode; active?: boolean }) {
  const colors = useColors();
  return <View style={[styles.pill, { backgroundColor: active ? colors.accent : colors.secondary }]}><Text style={{ color: active ? colors.accentForeground : colors.secondaryForeground, fontSize: 12, fontWeight: '600' }}>{children}</Text></View>;
}
export const styles = StyleSheet.create({
  screen: { flex: 1 }, content: { padding: 20, paddingBottom: 110 },
  seasonalMark: { position: 'absolute', top: 12, right: 16, width: 29, height: 29, borderRadius: 15, alignItems: 'center', justifyContent: 'center', opacity: .72, zIndex: 2 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', gap: 12, marginBottom: 22, paddingTop: 8 },
  headerCopy: { flex: 1, minWidth: 0 },
  eyebrow: { fontFamily: 'PlayfairDisplay_600SemiBold', fontSize: 12, letterSpacing: 1.4, fontWeight: '700', marginBottom: 6 }, title: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 32, lineHeight: 37, fontWeight: '700', letterSpacing: -.7 }, headerAction: { paddingBottom: 4 },
  card: { borderRadius: 22, borderWidth: 1, padding: 17, marginBottom: 13, shadowColor: '#4b3535', shadowOpacity: .06, shadowRadius: 12, shadowOffset: { width: 0, height: 5 }, elevation: 2 },
  row: { flexDirection: 'row', alignItems: 'center' }, iconButton: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' }, pill: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 20, alignSelf: 'flex-start' }, field: { borderWidth: 1, borderRadius: 16, paddingHorizontal: 15, paddingVertical: 13, fontSize: 16, marginBottom: 12 },
});