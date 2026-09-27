import React from 'react';
import { Stack, useRouter } from 'expo-router';
import { Text } from 'react-native';
import { Card, Header, Screen } from '@/components/ui';
import { useColors } from '@/hooks/useColors';

export default function Privacy() {
  const router = useRouter();
  const colors = useColors();
  const sections = [
    ['On this device', 'Your planner, tasks, existing journal, preferences, and weekly reflections are stored on this device. Signing in does not automatically upload this existing information.'],
    ['Your private scrapbook', 'When you sign in and create scrapbook entries, their text and photos are stored on the Dilly Do server for access from your account on other devices. Access to these records requires your account session. Choose photos only when you want to add them.'],
    ['Subscriptions', 'The app uses RevenueCat to check purchases made through Apple or Google. The store handles payment details; Dilly Do does not collect your bank card number.'],
    ['Optional AI', 'If you request AI planning or ideas, information needed for that request is sent to the app server and its AI provider. AI is optional, and your core planner remains usable without it.'],
    ['Your choices', 'You can edit or delete scrapbook entries and remove their photos in the app. Signing out does not delete existing device-local planner data.'],
  ];
  return <Screen><Stack.Screen options={{ headerShown: false }} /><Header eyebrow="YOUR INFORMATION" title="Privacy in Dilly Do" action="Back" onAction={() => router.back()} />
    {sections.map(([title, body]) => <Card key={title}><Text style={{ color: colors.foreground, fontSize: 17, fontWeight: '800', marginBottom: 6 }}>{title}</Text><Text style={{ color: colors.mutedForeground, lineHeight: 21 }}>{body}</Text></Card>)}
  </Screen>;
}