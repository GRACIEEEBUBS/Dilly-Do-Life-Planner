import React, { useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Link, Redirect, router } from 'expo-router';
import { useAuth, useSignUp } from '@clerk/expo';
import { useColors } from '@/hooks/useColors';
import { KeyboardAwareScrollViewCompat } from '@/components/KeyboardAwareScrollViewCompat';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function SignUpScreen() {
  if (!process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY) return <AuthUnavailable />;
  return <ConfiguredSignUp />;
}

function AuthUnavailable() {
  const colors = useColors();
  return (
    <View style={[styles.unavailable, { backgroundColor: colors.background }]}>
      <Text style={[styles.brand, { color: colors.primary }]}>Dilly Do</Text>
      <Text style={[styles.title, { color: colors.foreground }]}>Your planner is ready as a guest.</Text>
      <Text style={[styles.copy, { color: colors.mutedForeground }]}>Private-account sign-up is unavailable right now. Your planner stays on this device, and you can keep using it without an account.</Text>
      <Pressable accessibilityRole="button" style={[styles.button, { backgroundColor: colors.primary }]} onPress={() => router.replace('/')}>
        <Text style={[styles.buttonText, { color: colors.primaryForeground }]}>Back to my planner</Text>
      </Pressable>
    </View>
  );
}

function ConfiguredSignUp() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { signUp, errors, fetchStatus } = useSignUp();
  const { isSignedIn } = useAuth();
  const [emailAddress, setEmailAddress] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [needsVerification, setNeedsVerification] = useState(false);
  const busy = fetchStatus === 'fetching';

  const submit = async () => {
    setError('');
    try {
      const result = await signUp.password({ emailAddress: emailAddress.trim(), password });
      if (result.error) {
        setError(result.error.message || 'We could not create your account. Please check your details.');
        return;
      }
      await signUp.verifications.sendEmailCode();
      setNeedsVerification(true);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'We could not create your account. Please try again.');
    }
  };

  const verifyCode = async () => {
    setError('');
    try {
      const result = await signUp.verifications.verifyEmailCode({ code });
      if (result.error) {
        setError(result.error.message || 'That code could not be verified.');
        return;
      }
      if (signUp.status === 'complete') {
        await signUp.finalize({ navigate: ({ decorateUrl }) => router.replace(decorateUrl('/') as never) });
      } else {
        setError('Your verification is not complete yet. Check the code and try again.');
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'That code could not be verified.');
    }
  };

  if (isSignedIn) {
    return <Redirect href="/" />;
  }

  return (
    <KeyboardAwareScrollViewCompat
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + (Platform.OS === 'web' ? 67 : 20), paddingBottom: insets.bottom + (Platform.OS === 'web' ? 34 : 24) }]}
      bottomOffset={72}
    >
      <Text style={[styles.brand, { color: colors.primary }]}>Dilly Do</Text>
      <Text style={[styles.title, { color: colors.foreground }]}>{needsVerification ? 'Check your inbox.' : 'Make it yours.'}</Text>
      <Text style={[styles.copy, { color: colors.mutedForeground }]}>
        {needsVerification ? `Enter the verification code we sent to ${emailAddress}.` : 'Create a private account with email and password. Your old planner data stays on this device; your scrapbook syncs to your account.'}
      </Text>
      {needsVerification ? (
        <>
          <Text style={[styles.label, { color: colors.foreground }]}>Email verification code</Text>
          <TextInput accessibilityLabel="Email verification code" autoCapitalize="none" keyboardType="number-pad" value={code} onChangeText={setCode} placeholder="Enter your code" placeholderTextColor={colors.mutedForeground} style={[styles.input, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.card }]} />
          {errors.fields.code?.message ? <Text style={[styles.error, { color: colors.destructive }]}>{errors.fields.code.message}</Text> : null}
          <AuthButton disabled={!code || busy} busy={busy} label="Verify and create account" onPress={() => void verifyCode()} />
          <TextButton label="Send a new code" color={colors.primary} disabled={busy} onPress={() => void signUp.verifications.sendEmailCode().catch(() => setError('We could not send a new code. Please try again.'))} />
        </>
      ) : (
        <>
          <Text style={[styles.label, { color: colors.foreground }]}>Email address</Text>
          <TextInput accessibilityLabel="Email address" autoCapitalize="none" autoComplete="email" keyboardType="email-address" value={emailAddress} onChangeText={setEmailAddress} placeholder="you@example.com" placeholderTextColor={colors.mutedForeground} style={[styles.input, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.card }]} />
          {errors.fields.emailAddress?.message ? <Text style={[styles.error, { color: colors.destructive }]}>{errors.fields.emailAddress.message}</Text> : null}
          <Text style={[styles.label, { color: colors.foreground }]}>Password</Text>
          <TextInput accessibilityLabel="Password" autoComplete="new-password" secureTextEntry value={password} onChangeText={setPassword} placeholder="Create a password" placeholderTextColor={colors.mutedForeground} style={[styles.input, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.card }]} onSubmitEditing={() => void submit()} />
          {errors.fields.password?.message ? <Text style={[styles.error, { color: colors.destructive }]}>{errors.fields.password.message}</Text> : null}
          <AuthButton disabled={!emailAddress.trim() || !password || busy} busy={busy} label="Create account" onPress={() => void submit()} />
        </>
      )}
      {error ? <Text accessibilityRole="alert" style={[styles.error, { color: colors.destructive }]}>{error}</Text> : null}
      <View style={styles.footer}>
        <Text style={{ color: colors.mutedForeground }}>Already have an account? </Text>
        <Link href={'/sign-in' as never} style={{ color: colors.primary, fontWeight: '700' }}>Sign in</Link>
      </View>
      <TextButton label="Continue as guest" color={colors.mutedForeground} onPress={() => router.replace('/')} />
      <View nativeID="clerk-captcha" />
    </KeyboardAwareScrollViewCompat>
  );
}

function AuthButton({ disabled, busy, label, onPress }: { disabled: boolean; busy: boolean; label: string; onPress: () => void }) {
  const colors = useColors();
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled, busy }} disabled={disabled} onPress={onPress} style={[styles.button, { backgroundColor: colors.primary, opacity: disabled ? 0.55 : 1 }]}>
      {busy ? <ActivityIndicator color={colors.primaryForeground} /> : <Text style={[styles.buttonText, { color: colors.primaryForeground }]}>{label}</Text>}
    </Pressable>
  );
}

function TextButton({ label, color, disabled = false, onPress }: { label: string; color: string; disabled?: boolean; onPress: () => void }) {
  return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={styles.textButton}><Text style={{ color, fontWeight: '700', opacity: disabled ? 0.5 : 1 }}>{label}</Text></Pressable>;
}

const styles = StyleSheet.create({
  unavailable: { flex: 1, justifyContent: 'center', paddingHorizontal: 26, paddingVertical: 32 },
  content: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 26, maxWidth: 540, width: '100%', alignSelf: 'center' },
  brand: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 19, marginBottom: 16 },
  title: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 32, lineHeight: 38, fontWeight: '700', marginBottom: 10 },
  copy: { fontSize: 15, lineHeight: 22, marginBottom: 26 },
  label: { fontWeight: '700', marginBottom: 7 },
  input: { borderWidth: 1, borderRadius: 16, paddingHorizontal: 15, paddingVertical: 14, fontSize: 16, marginBottom: 16 },
  button: { minHeight: 52, borderRadius: 18, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20, marginTop: 6 },
  buttonText: { fontWeight: '800', fontSize: 16 },
  textButton: { alignSelf: 'center', paddingVertical: 13, paddingHorizontal: 12 },
  error: { fontSize: 14, lineHeight: 20, marginTop: 8 },
  footer: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: 24 },
});