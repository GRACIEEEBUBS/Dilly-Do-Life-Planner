import React from 'react';
import { Alert, Keyboard, Modal, ModalProps, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { usePathname, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useColors } from '@/hooks/useColors';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';

export function HomeExit({ always = false, onBeforeExit, warnBeforeExit = false }: {
  always?: boolean;
  onBeforeExit?: () => void;
  warnBeforeExit?: boolean;
}) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const pathname = usePathname();
  if (!always && pathname === '/') return null;

  const goHome = () => {
    Keyboard.dismiss();
    onBeforeExit?.();
    router.replace('/' as never);
  };
  const exit = () => {
    if (!warnBeforeExit && pathname !== '/scrapbook') { goHome(); return; }
    const message = 'Saved items will be kept. Any unsaved changes on this screen may be lost.';
    if (Platform.OS === 'web') {
      if (globalThis.confirm(`Return to Home?\n\n${message}`)) goHome();
    } else {
      Alert.alert('Return to Home?', message, [
        { text: 'Stay here', style: 'cancel' },
        { text: 'Go Home', onPress: goHome },
      ]);
    }
  };
  return <View style={[local.bar, { backgroundColor: colors.background, paddingTop: Math.max(insets.top, Platform.OS === 'web' ? 67 : 8), borderBottomColor: colors.border }]}>
    <Pressable accessibilityRole="button" accessibilityLabel="Exit to Home, the main screen" onPress={exit} hitSlop={6} style={[local.button, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <Ionicons name="home-outline" size={19} color={colors.foreground} />
      <Text style={{ color: colors.foreground, fontSize: 14, fontWeight: '700' }}>Exit to Home</Text>
    </Pressable>
  </View>;
}

// Native modals cover the route-level navigation, so they need their own exit.
export function HomeModal({ children, onRequestClose, ...props }: Omit<ModalProps, 'onRequestClose'> & { onRequestClose?: () => void }) {
  const insets = useSafeAreaInsets();
  return <Modal {...props} onRequestClose={onRequestClose}>
    <View style={local.fill}>
      <HomeExit always warnBeforeExit onBeforeExit={onRequestClose} />
      <KeyboardAvoidingView enabled={Platform.OS !== 'web'} behavior="padding" style={[local.fill, { paddingBottom: insets.bottom }]}>{children}</KeyboardAvoidingView>
    </View>
  </Modal>;
}

const local = StyleSheet.create({
  fill: { flex: 1, minHeight: 0 },
  bar: { flexShrink: 0, paddingHorizontal: 20, paddingBottom: 8, borderBottomWidth: StyleSheet.hairlineWidth },
  button: { alignSelf: 'flex-start', minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, borderWidth: 1, borderRadius: 12 },
});
