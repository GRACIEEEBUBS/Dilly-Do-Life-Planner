import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useColors } from '@/hooks/useColors';
import { Activity, Hobby, useDillyDo } from '@/context/DillyDoContext';
import { BubbleButton, Card, Field, Header, IconButton, Pill, Screen, styles, VisualImage } from '@/components/ui';

type Mode = 'hobbies' | 'activities';
type FinderOption = { value: string; label: string; tags: string[] };
type FinderQuestion = { key: string; title: string; detail: string; options: FinderOption[] };

const finderQuestions: FinderQuestion[] = [
  { key: 'place', title: 'Where would you rather spend time?', detail: 'Choose the setting that feels easiest today.', options: [{ value: 'inside', label: 'Inside', tags: ['indoor'] }, { value: 'outside', label: 'Outside', tags: ['outdoor', 'nature'] }] },
  { key: 'company', title: 'What kind of company sounds right?', detail: 'There is no wrong answer.', options: [{ value: 'alone', label: 'Just me', tags: ['alone'] }, { value: 'social', label: 'With people', tags: ['social'] }] },
  { key: 'energy', title: 'How much energy do you have?', detail: 'Pick the pace you can genuinely enjoy.', options: [{ value: 'gentle', label: 'Gentle and calm', tags: ['short', 'relaxation'] }, { value: 'active', label: 'A little more active', tags: ['movement', 'outdoor'] }] },
  { key: 'making', title: 'What sounds most satisfying?', detail: 'Think about the kind of finish you want.', options: [{ value: 'creative', label: 'Making something', tags: ['creative', 'making'] }, { value: 'practical', label: 'Learning something useful', tags: ['practical', 'technology'] }] },
  { key: 'interest', title: 'Which rabbit hole would you explore?', detail: 'Your curiosity is a good guide.', options: [{ value: 'art', label: 'Art and detail', tags: ['creative'] }, { value: 'nature', label: 'Nature and noticing', tags: ['nature', 'outdoor'] }, { value: 'tech', label: 'Tools and technology', tags: ['technology'] }] },
  { key: 'time', title: 'How much time do you have?', detail: 'We will keep the suggestions realistic.', options: [{ value: 'short', label: '15–30 minutes', tags: ['short'] }, { value: 'long', label: 'An hour or more', tags: ['long-term', 'making'] }] },
  { key: 'budget', title: 'What is your budget today?', detail: 'Free ideas are always welcome.', options: [{ value: 'free', label: 'Use what I have', tags: ['free'] }, { value: 'small', label: 'I can spend a little', tags: ['making'] }] },
  { key: 'space', title: 'How much space do you have?', detail: 'A small surface can be enough.', options: [{ value: 'small', label: 'A small corner', tags: ['indoor', 'alone'] }, { value: 'room', label: 'Room to spread out', tags: ['making', 'creative'] }] },
  { key: 'boredom', title: 'How easily do you get bored?', detail: 'This helps us choose the right amount of variety.', options: [{ value: 'quickly', label: 'I like quick wins', tags: ['short'] }, { value: 'focus', label: 'I enjoy getting absorbed', tags: ['long-term', 'technology'] }] },
  { key: 'skill', title: 'What would you like to grow?', detail: 'A hobby can be playful and still teach you something.', options: [{ value: 'expression', label: 'Self-expression', tags: ['creative'] }, { value: 'skill', label: 'A practical skill', tags: ['practical', 'making'] }] },
  { key: 'season', title: 'Which kind of day are you imagining?', detail: 'We use this as a gentle mood cue.', options: [{ value: 'cozy', label: 'Cozy and quiet', tags: ['indoor', 'alone'] }, { value: 'fresh', label: 'Fresh air and movement', tags: ['outdoor', 'nature'] }] },
  { key: 'material', title: 'What do you already have nearby?', detail: 'Starting with what you own keeps hobbies approachable.', options: [{ value: 'paper', label: 'Paper or art supplies', tags: ['creative', 'making'] }, { value: 'phone', label: 'A phone or computer', tags: ['technology', 'free'] }, { value: 'plants', label: 'Plants or outdoor space', tags: ['nature', 'practical'] }] },
];

function scoreHobbies(hobbies: Hobby[], answers: Record<string, FinderOption>) {
  return hobbies.map(hobby => {
    const score = Object.values(answers).reduce((total, answer) => total + answer.tags.reduce((points, tag) => points + (hobby.tags.includes(tag) ? 2 : 0), 0), 0);
    return { id: hobby.id, score };
  }).sort((a, b) => b.score - a.score).slice(0, 10).map(item => item.id);
}

export default function Discover() {
  const colors = useColors();
  const { hobbies, activities, savedHobbies, saveHobby, addTask, today } = useDillyDo();
  const [query, setQuery] = useState('');
  const [mode, setMode] = useState<Mode>('hobbies');
  const [selectedHobby, setSelectedHobby] = useState<string | null>(null);
  const [finderOpen, setFinderOpen] = useState(false);
  const [finderStep, setFinderStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, FinderOption>>({});
  const [finderResults, setFinderResults] = useState<string[] | null>(null);

  const searchHobbies = useMemo(() => hobbies.filter(hobby => `${hobby.name} ${hobby.reason} ${hobby.tags.join(' ')}`.toLowerCase().includes(query.toLowerCase())).slice(0, 10), [hobbies, query]);
  const searchActivities = useMemo(() => activities.filter(activity => `${activity.name} ${activity.description} ${activity.category}`.toLowerCase().includes(query.toLowerCase())).slice(0, 10), [activities, query]);
  const recommended = finderResults ? hobbies.filter(hobby => finderResults.includes(hobby.id)).slice(0, 10) : searchHobbies;
  const chosen = hobbies.find(hobby => hobby.id === selectedHobby);
  const question = finderQuestions[finderStep];

  const beginFinder = () => {
    setFinderOpen(true);
    setFinderStep(0);
    setAnswers({});
    setFinderResults(null);
  };

  const chooseFinderOption = (option: FinderOption) => {
    const nextAnswers = { ...answers, [question.key]: option };
    setAnswers(nextAnswers);
    if (finderStep === finderQuestions.length - 1) {
      setFinderResults(scoreHobbies(hobbies, nextAnswers));
      setFinderOpen(false);
    } else {
      setFinderStep(step => step + 1);
    }
  };

  const addHobbyToPlan = (hobby: Hobby) => {
    addTask({ title: `Try ${hobby.name}`, date: today, time: 'Anytime', category: 'Hobby', priority: 'low', completed: false, notes: hobby.reason, image: hobby.image });
    setSelectedHobby(null);
  };

  return (
    <Screen>
      <Header eyebrow="DISCOVER" title="Find your next little thing." />
      <Field value={query} onChangeText={setQuery} placeholder="Search hobbies and activities" />
      <View style={[local.segment, { backgroundColor: colors.secondary }]}>
         {(['hobbies', 'activities'] as Mode[]).map(item => <BubbleButton key={item} onPress={() => setMode(item)} style={[local.segmentButton, mode === item && { backgroundColor: colors.card }]}><Text style={{ color: mode === item ? colors.foreground : colors.secondaryForeground, fontWeight: '800' }}>{item[0].toUpperCase() + item.slice(1)}</Text></BubbleButton>)}
      </View>

      {mode === 'hobbies' ? <>
        <Card style={{ backgroundColor: colors.accent, borderColor: colors.accent }}>
          <View style={styles.row}><Ionicons name="sparkles" size={25} color={colors.primary} /><View style={{ marginLeft: 12, flex: 1 }}><Text style={{ color: colors.foreground, fontSize: 17, fontWeight: '900' }}>Hobby Finder</Text><Text style={{ color: colors.mutedForeground, marginTop: 4 }}>Twelve tiny questions, then a short list matched to your energy, time, space, and interests.</Text></View></View>
           <BubbleButton onPress={beginFinder} style={[local.cta, { backgroundColor: colors.card }]}><Text style={{ color: colors.foreground, fontWeight: '800' }}>{finderResults ? 'Take the quiz again' : 'Find my hobbies'}</Text><Ionicons name="arrow-forward" size={18} color={colors.primary} /></BubbleButton>
           {finderResults && <BubbleButton onPress={() => setFinderResults(null)} style={{ marginTop: 12 }}><Text style={{ color: colors.accentForeground, fontWeight: '700' }}>Clear quiz results</Text></BubbleButton>}
        </Card>
        {chosen && <HobbyDetail hobby={chosen} colors={colors} saved={savedHobbies.includes(chosen.id)} onClose={() => setSelectedHobby(null)} onSave={() => saveHobby(chosen.id)} onAdd={() => addHobbyToPlan(chosen)} />}
        <Text style={[local.heading, { color: colors.foreground }]}>{finderResults ? 'Your matches' : 'Top matches'} · {recommended.length}</Text>
        {recommended.length === 0 ? <Card><Text style={{ color: colors.mutedForeground }}>No matches yet. Try a broader search or take the Hobby Finder quiz.</Text></Card> : recommended.map(hobby => <HobbyCard key={hobby.id} hobby={hobby} colors={colors} saved={savedHobbies.includes(hobby.id)} onSave={() => saveHobby(hobby.id)} onOpen={() => setSelectedHobby(hobby.id)} />)}
      </> : <>
        <Text style={[local.heading, { color: colors.foreground }]}>Activities · {searchActivities.length}</Text>
        {searchActivities.length === 0 ? <Card><Text style={{ color: colors.mutedForeground }}>Nothing matched that search. Try “creative”, “outside”, or “friends”.</Text></Card> : searchActivities.map(activity => <ActivityCard key={activity.id} activity={activity} colors={colors} onStart={() => addTask({ title: activity.name, date: today, time: 'Anytime', category: activity.category, priority: 'low', completed: false, notes: activity.description, image: activity.image })} />)}
      </>}

      {finderOpen && <View style={[local.finderPanel, { backgroundColor: colors.card, borderColor: colors.border }]}><View style={styles.row}><View style={{ flex: 1 }}><Text style={[local.finderEyebrow, { color: colors.primary }]}>QUESTION {finderStep + 1} OF {finderQuestions.length}</Text><Text style={[local.finderTitle, { color: colors.foreground }]}>{question.title}</Text></View><IconButton name="close" onPress={() => setFinderOpen(false)} /></View><Text style={{ color: colors.mutedForeground, marginTop: 7, lineHeight: 20 }}>{question.detail}</Text><View style={local.finderProgress}><View style={[local.finderProgressFill, { backgroundColor: colors.primary, width: `${((finderStep + 1) / finderQuestions.length) * 100}%` }]} /></View>{question.options.map(option => <BubbleButton key={option.value} onPress={() => chooseFinderOption(option)} style={[local.finderOption, { backgroundColor: colors.secondary }]}><Text style={{ color: colors.foreground, fontSize: 16, fontWeight: '800' }}>{option.label}</Text><Ionicons name="arrow-forward" size={18} color={colors.primary} /></BubbleButton>)}{finderStep > 0 && <BubbleButton onPress={() => setFinderStep(step => step - 1)} style={{ alignSelf: 'center', marginTop: 9 }}><Text style={{ color: colors.mutedForeground, fontWeight: '700' }}>Back</Text></BubbleButton>}</View>}
    </Screen>
  );
}

function HobbyCard({ hobby, colors, saved, onSave, onOpen }: { hobby: Hobby; colors: ReturnType<typeof useColors>; saved: boolean; onSave: () => void; onOpen: () => void }) {
  return <Card style={local.visualCard}>
    {hobby.image ? <View><VisualImage source={hobby.image} style={local.heroImage} icon={hobby.icon as keyof typeof Ionicons.glyphMap} /><BubbleButton accessibilityLabel={`Save ${hobby.name}`} onPress={onSave} style={[local.heart, { backgroundColor: colors.card }]} hitSlop={8}><Ionicons name={saved ? 'heart' : 'heart-outline'} size={21} color={saved ? colors.primary : colors.foreground} /></BubbleButton></View> : null}
     <View style={[styles.row, hobby.image ? { marginTop: 15 } : undefined]}><View style={[local.icon, { backgroundColor: colors.secondary }]}><Ionicons name={hobby.icon as keyof typeof Ionicons.glyphMap} size={24} color={colors.primary} /></View><View style={{ flex: 1, marginLeft: 13 }}><Text style={[local.name, { color: colors.foreground }]}>{hobby.name}</Text><Text style={{ color: colors.mutedForeground, marginTop: 5, lineHeight: 20 }}>{hobby.reason}</Text><View style={local.pills}><Pill>{hobby.difficulty}</Pill><Pill>{hobby.time}</Pill><Pill>{hobby.cost}</Pill><Pill>{hobby.indoor ? 'Indoor' : 'Outdoor'}</Pill></View></View>{!hobby.image && <BubbleButton accessibilityLabel={`Save ${hobby.name}`} onPress={onSave} hitSlop={8}><Ionicons name={saved ? 'heart' : 'heart-outline'} size={23} color={saved ? colors.primary : colors.mutedForeground} /></BubbleButton>}</View>
    <BubbleButton onPress={onOpen} style={[local.detailLink, { borderColor: colors.border }]}><Text style={{ color: colors.primary, fontWeight: '900' }}>See the idea</Text><Ionicons name="arrow-forward" size={17} color={colors.primary} /></BubbleButton>
  </Card>;
}

function HobbyDetail({ hobby, colors, saved, onClose, onSave, onAdd }: { hobby: Hobby; colors: ReturnType<typeof useColors>; saved: boolean; onClose: () => void; onSave: () => void; onAdd: () => void }) {
  const steps = hobby.instructions ?? ['Gather what you already have.', `Set a ${hobby.time.toLowerCase()} timer.`, 'Make the simplest version, without aiming for perfect.'];
  return <Card style={{ backgroundColor: colors.secondary, borderColor: colors.secondary }}>
    {hobby.image ? <VisualImage source={hobby.image} style={local.detailImage} icon={hobby.icon as keyof typeof Ionicons.glyphMap} /> : null}
    <View style={[styles.row, hobby.image ? { marginTop: 15 } : undefined]}><Ionicons name={hobby.icon as keyof typeof Ionicons.glyphMap} size={28} color={colors.primary} /><Text style={[local.detailTitle, { color: colors.foreground }]}>{hobby.name}</Text><IconButton name="close-circle" onPress={onClose} color={colors.mutedForeground} /></View>
    <Text style={{ color: colors.mutedForeground, lineHeight: 21, marginTop: 10 }}>{hobby.reason}</Text><View style={local.detailPills}><Pill>{hobby.time}</Pill><Pill>{hobby.difficulty}</Pill><Pill>{hobby.cost}</Pill><Pill>{hobby.indoor ? 'Indoor' : 'Outdoor'}</Pill></View>
    {hobby.materials?.length ? <><Text style={[local.stepHeading, { color: colors.foreground }]}>What you will need</Text><Text style={{ color: colors.foreground, lineHeight: 21 }}>{hobby.materials.map(material => `• ${material}`).join('\n')}</Text></> : null}
    <Text style={[local.stepHeading, { color: colors.foreground }]}>How to try it</Text><Text style={{ color: colors.foreground, lineHeight: 21 }}>{steps.map((step, index) => `${index + 1}. ${step}`).join('\n')}</Text>
    <View style={local.detailActions}><BubbleButton onPress={onAdd} style={[local.tryButton, { backgroundColor: colors.primary }]}><Text style={{ color: colors.primaryForeground, textAlign: 'center', fontWeight: '900' }}>Add to my schedule</Text></BubbleButton><BubbleButton onPress={onSave} style={[local.saveButton, { borderColor: colors.primary }]}><Ionicons name={saved ? 'heart' : 'heart-outline'} size={17} color={colors.primary} /><Text style={{ color: colors.primary, fontWeight: '800', marginLeft: 6 }}>{saved ? 'Saved' : 'Save'}</Text></BubbleButton></View>
  </Card>;
}

function ActivityCard({ activity, colors, onStart }: { activity: Activity; colors: ReturnType<typeof useColors>; onStart: () => void }) {
  return <Card style={local.visualCard}>{activity.image ? <VisualImage source={activity.image} style={local.heroImage} icon={activity.icon as keyof typeof Ionicons.glyphMap} /> : null}<View style={[styles.row, activity.image ? { marginTop: 15 } : undefined]}><View style={[local.icon, { backgroundColor: colors.secondary }]}><Ionicons name={activity.icon as keyof typeof Ionicons.glyphMap} size={24} color={colors.primary} /></View><View style={{ flex: 1, marginLeft: 13 }}><Text style={[local.name, { color: colors.foreground }]}>{activity.name}</Text><Text style={{ color: colors.mutedForeground, lineHeight: 20, marginTop: 5 }}>{activity.description}</Text><View style={local.pills}><Pill>{activity.category}</Pill><Pill>{activity.time}</Pill><Pill>{activity.cost}</Pill><Pill>{activity.indoor ? 'Indoor' : 'Outdoor'}</Pill></View></View></View><BubbleButton onPress={onStart} style={[local.startButton, { backgroundColor: colors.primary }]}><Text style={{ color: colors.primaryForeground, textAlign: 'center', fontWeight: '900' }}>Add to my schedule</Text></BubbleButton></Card>;
}

const local = StyleSheet.create({
  segment: { flexDirection: 'row', gap: 4, padding: 4, borderRadius: 17, marginBottom: 10 },
  segmentButton: { flex: 1, paddingVertical: 11, borderRadius: 13, alignItems: 'center' },
  cta: { marginTop: 17, borderRadius: 14, padding: 13, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  heading: { fontSize: 21, fontWeight: '800', marginTop: 11, marginBottom: 12 },
  visualCard: { padding: 12 },
  heroImage: { width: '100%', height: 168, borderRadius: 17 },
  detailImage: { width: '100%', height: 190, borderRadius: 17 },
  heart: { position: 'absolute', right: 11, top: 11, width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  icon: { height: 47, width: 47, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: 18, fontWeight: '800' },
  pills: { flexDirection: 'row', gap: 6, marginTop: 12, flexWrap: 'wrap' },
  detailTitle: { flex: 1, fontSize: 20, fontWeight: '900', marginLeft: 10 },
  detailPills: { flexDirection: 'row', gap: 6, marginTop: 13, flexWrap: 'wrap' },
  stepHeading: { fontSize: 15, fontWeight: '900', marginTop: 15, marginBottom: 6 },
  detailActions: { flexDirection: 'row', gap: 9, marginTop: 16 },
  tryButton: { flex: 1, padding: 14, borderRadius: 14 },
  saveButton: { paddingHorizontal: 14, borderWidth: 1.5, borderRadius: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  detailLink: { marginTop: 15, paddingTop: 13, borderTopWidth: 1, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  startButton: { padding: 13, borderRadius: 14, marginTop: 15 },
  finderPanel: { borderWidth: 1, borderRadius: 22, padding: 18, marginBottom: 15 },
  finderEyebrow: { fontSize: 11, fontWeight: '900', letterSpacing: 1.1 },
  finderTitle: { fontSize: 23, fontWeight: '900', marginTop: 6, lineHeight: 28 },
  finderProgress: { height: 6, backgroundColor: '#f3ebe7', borderRadius: 6, overflow: 'hidden', marginVertical: 18 },
  finderProgressFill: { height: 6, borderRadius: 6 },
  finderOption: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 15, borderRadius: 15, marginBottom: 9 },
});