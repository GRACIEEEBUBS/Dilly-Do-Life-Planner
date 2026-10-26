import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { ReactNode } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { Card, Header, Screen } from '@/components/ui';
import { useColors } from '@/hooks/useColors';
import { useSubscription } from '@/lib/revenuecat';

export function ProFeatureGate({ feature, children, embedded = false, onUpgrade }: {
  feature: string; children: ReactNode; embedded?: boolean; onUpgrade?: () => void;
}) {
  const { hasFeatureAccess, isLoading } = useSubscription();
  const colors = useColors();
  const router = useRouter();
  if (hasFeatureAccess) return <>{children}</>;
  const content = isLoading ? <ActivityIndicator color={colors.primary} accessibilityLabel="Checking Pro access" /> : <>
    <Header eyebrow="DILLY DO PRO" title={feature} />
    <Card>
      <Ionicons name="lock-closed-outline" size={30} color={colors.primary} />
      <Text style={{ color: colors.foreground, fontSize: 20, fontWeight: '800', marginTop: 14 }}>{feature} is included with Pro</Text>
      <Text style={{ color: colors.mutedForeground, lineHeight: 21, marginTop: 10 }}>Unlock Important Projects, Morning Focus, your personalized Crazy Day planner, and extra colours with a monthly or yearly subscription. Existing saved items are kept if your subscription ends.</Text>
      <Pressable accessibilityRole="button" onPress={() => { onUpgrade?.(); router.push('/pro-pack'); }} style={{ backgroundColor: colors.primary, borderRadius: 16, padding: 17, marginTop: 20 }}>
        <Text style={{ color: colors.primaryForeground, textAlign: 'center', fontWeight: '900' }}>See Dilly Do Pro</Text>
      </Pressable>
      {embedded && onUpgrade ? <Pressable accessibilityRole="button" onPress={onUpgrade} style={{ padding: 16 }}><Text style={{ color: colors.primary, textAlign: 'center', fontWeight: '800' }}>Not now</Text></Pressable> : null}
    </Card>
  </>;
  return embedded ? <View style={{ padding: 20 }}>{content}</View> : <Screen>{content}</Screen>;
}
