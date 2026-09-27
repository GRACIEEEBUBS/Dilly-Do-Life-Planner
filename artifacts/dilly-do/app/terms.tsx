import React from 'react';
import { Stack, useRouter } from 'expo-router';
import { Text } from 'react-native';
import { Card, Header, Screen } from '@/components/ui';
import { useColors } from '@/hooks/useColors';

export default function Terms() {
  const router = useRouter();
  const colors = useColors();
  const sections = [
    ['Your free app', 'Planning, basic hobby discovery, projects, journaling, and basic scrapbook entries remain available without Dilly Do Pro.'],
    ['Optional subscription', 'Dilly Do Pro currently unlocks 20 additional colour combinations. Monthly and yearly plans appear only when offered by your device’s store. The final localized price and renewal details appear in the store confirmation before you pay.'],
    ['Renewal and cancellation', 'The store manages recurring billing. You can cancel future renewals in your Apple or Google subscription settings. Access continues only while RevenueCat reports an active Pro entitlement.'],
    ['Restore and support', 'Use Restore subscription in the Pro page if you reinstall or change devices. If a purchase is not found, check that you are signed into the same Apple or Google store account.'],
  ];
  return <Screen><Stack.Screen options={{ headerShown: false }} /><Header eyebrow="SUBSCRIPTIONS" title="Terms of use" action="Back" onAction={() => router.back()} />
    {sections.map(([title, body]) => <Card key={title}><Text style={{ color: colors.foreground, fontSize: 17, fontWeight: '800', marginBottom: 6 }}>{title}</Text><Text style={{ color: colors.mutedForeground, lineHeight: 21 }}>{body}</Text></Card>)}
  </Screen>;
}