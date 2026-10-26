import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { HomeModal as Modal } from '@/components/HomeExit';
import { useRouter } from 'expo-router';
import { useAuth } from '@clerk/expo';
import { useColors } from '@/hooks/useColors';
import { Activity, Hobby, Project, useDillyDo } from '@/context/DillyDoContext';
import { SeasonalTag } from '@/data/activityCatalog';
import { daySections, DaySection, groupByDaySection } from '@/data/daySections';
import { getSeasonalContext, isIdeaAvailable, SeasonalCycle, seasonLabels } from '@/data/seasonalAvailability';
import { useCurrentLocalDate } from '@/hooks/useCurrentLocalDate';
import { BubbleButton, Card, Field, Header, IconButton, Pill, Screen, styles, VisualImage } from '@/components/ui';
import { createScrapbook } from '@/lib/scrapbookApi';
import { localDateKey } from '@/data/dateKeys';

type Mode = 'hobbies' | 'activities';
type ProjectLinkTarget = { kind: 'hobby' | 'activity'; id: string; name: string };
type FinderOption = { value: string; label: string; tags: string[] };
type FinderQuestion = { key: string; title: string; detail: string; options: FinderOption[] };
type Filters = { category: string; time: string; difficulty: string; place: string; mood: string };

const emptyFilters: Filters = { category: 'All', time: 'Any', difficulty: 'Any', place: 'Either', mood: 'Any' };
const timeOptions = ['Any', '5–10 min', '15–30 min', '30–60 min', '1+ hour'];
const difficultyOptions = ['Any', 'Beginner', 'Intermediate', 'Advanced'];
const placeOptions = ['Either', 'Indoor', 'Outdoor'];
const moodOptions = ['Any', 'Calm', 'Creative', 'Energetic', 'Social', 'Curious', 'Productive'];
const sectionIcons: Record<DaySection, keyof typeof Ionicons.glyphMap> = { morning: 'sunny-outline', extra: 'sparkles-outline', evening: 'moon-outline' };
const seasonOrder: SeasonalCycle[] = ['spring', 'summer', 'autumn', 'winter'];

function isSeasonalIdea(item: Hobby | Activity) {
  return Boolean(item.availability && item.availability.kind !== 'year-round');
}

function isIdeaForSeason(item: Hobby | Activity, season: SeasonalCycle) {
  if (!item.availability || item.availability.kind === 'year-round') return false;
  if (item.availability.kind === 'special-event') return season === 'spring';
  return item.availability.season === season;
}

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

function categoryFor(item: Hobby | Activity) {
  if (item.category) {
    if (item.category === 'Cooking') return 'Food';
    if (item.category === 'Outdoors') return 'Nature & Outdoors';
    if (item.category === 'Relax') return 'Relaxing';
    if (item.category === 'Friends') return 'Social';
    if (item.category === 'Movement') return 'Active';
    if (item.category === 'Productive') return 'Learning';
    return item.category;
  }
  if (item.tags?.includes('nature')) return 'Nature & Outdoors';
  if (item.tags?.includes('movement')) return 'Active';
  if (item.tags?.includes('relaxation')) return 'Relaxing';
  if (item.tags?.includes('social')) return 'Social';
  return 'Creative';
}

function timeBucket(time: string) {
  const minutes = Number(time.match(/\d+/)?.[0] ?? 30);
  if (minutes <= 10) return '5–10 min';
  if (minutes <= 30) return '15–30 min';
  if (minutes <= 60) return '30–60 min';
  return '1+ hour';
}

function normalizedDifficulty(difficulty?: string) {
  if (difficulty === 'Easy') return 'Beginner';
  if (difficulty === 'Medium') return 'Intermediate';
  if (difficulty === 'Hard') return 'Advanced';
  return difficulty ?? 'Beginner';
}

function durationSearchTerms(time: string) {
  const minutes = Number(time.match(/\d+/)?.[0] ?? 30);
  return [`${minutes} min`, `${minutes} mins`, `${minutes} minute`, `${minutes} minutes`, timeBucket(time).toLowerCase()];
}

function searchableText(item: Hobby | Activity) {
  const description = 'reason' in item ? item.reason : item.description;
  return [item.name, description, item.details, item.category, item.tags?.join(' '), item.materials?.join(' '), item.time, ...durationSearchTerms(item.time), normalizedDifficulty(item.difficulty), item.indoor ? 'indoor inside' : 'outdoor outside', item.group ? 'social friends' : 'solo alone'].filter(Boolean).join(' ').toLowerCase();
}

function matchesFilters(item: Hobby | Activity, filters: Filters) {
  const tags = item.tags ?? [];
  const mood = filters.mood.toLowerCase();
  return (filters.category === 'All' || categoryFor(item) === filters.category)
    && (filters.time === 'Any' || timeBucket(item.time) === filters.time)
    && (filters.difficulty === 'Any' || normalizedDifficulty(item.difficulty) === filters.difficulty)
    && (filters.place === 'Either' || (filters.place === 'Indoor') === item.indoor)
    && (filters.mood === 'Any' || tags.includes(mood) || searchableText(item).includes(mood));
}

function optionsFor(items: Array<Hobby | Activity>) {
  return {
    category: ['All', ...Array.from(new Set(items.map(categoryFor))).sort()],
    time: timeOptions.filter(option => option === 'Any' || items.some(item => timeBucket(item.time) === option)),
    difficulty: difficultyOptions.filter(option => option === 'Any' || items.some(item => normalizedDifficulty(item.difficulty) === option)),
    place: placeOptions.filter(option => option === 'Either' || items.some(item => item.indoor === (option === 'Indoor'))),
    mood: moodOptions.filter(option => option === 'Any' || items.some(item => matchesFilters(item, { ...emptyFilters, mood: option }))),
  };
}

function searchRank(item: Hobby | Activity, needle: string) {
  const name = item.name.toLowerCase();
  return name === needle ? 0 : name.startsWith(needle) ? 1 : name.includes(needle) ? 2 : 3;
}

type RecommendationProfile = {
  selectedReferences: Set<string>;
  categories: Set<string>;
  tags: Set<string>;
};

function buildRecommendationProfile(chosenActivityIds: string[], hobbies: Hobby[], activities: Activity[], quizAnswers: Record<string, string[]>): RecommendationProfile {
  const selectedItems = chosenActivityIds.reduce<Array<Hobby | Activity>>((items, reference) => {
    const [type, id] = reference.split(':');
    if (type === 'hobby') {
      const hobby = hobbies.find(item => item.id === id);
      if (hobby) items.push(hobby);
    }
    if (type === 'activity') {
      const activity = activities.find(item => item.id === id);
      if (activity) items.push(activity);
    }
    return items;
  }, []);

  return {
    selectedReferences: new Set(chosenActivityIds),
    categories: new Set(selectedItems.map(categoryFor)),
    tags: new Set([...selectedItems.flatMap(item => item.tags ?? []), ...Object.values(quizAnswers).flat()]),
  };
}

function recommendationScore(item: Hobby | Activity, mode: Mode, profile: RecommendationProfile, currentSeason: SeasonalTag) {
  const reference = `${mode === 'hobbies' ? 'hobby' : 'activity'}:${item.id}`;
  const sharedTags = (item.tags ?? []).filter(tag => profile.tags.has(tag)).length;
  return (profile.selectedReferences.has(reference) ? 1000 : 0)
    + (item.seasons?.includes(currentSeason) ? 300 : 0)
    + (profile.categories.has(categoryFor(item)) ? 100 : 0)
    + sharedTags * 10;
}

function prioritizeRecommendations<T extends Hobby | Activity>(items: T[], mode: Mode, profile: RecommendationProfile, currentSeason: SeasonalTag) {
  if (!profile.selectedReferences.size && !profile.tags.size) return items;
  return items
    .map((item, index) => ({ item, index, score: recommendationScore(item, mode, profile, currentSeason) }))
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .map(({ item }) => item);
}

export default function Discover() {
  if (!process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY) {
    return <DiscoverContent getToken={async () => null} isSignedIn={false} />;
  }
  return <AuthenticatedDiscover />;
}

function AuthenticatedDiscover() {
  const { getToken, isSignedIn } = useAuth();
  return <DiscoverContent getToken={getToken} isSignedIn={Boolean(isSignedIn)} />;
}

function DiscoverContent({ getToken, isSignedIn }: { getToken: () => Promise<string | null>; isSignedIn: boolean }) {
  const colors = useColors();
  const router = useRouter();
  const currentDate = useCurrentLocalDate();
  const seasonalContext = getSeasonalContext(currentDate);
  const currentSeason: SeasonalTag = seasonalContext.season === 'autumn' ? 'fall' : seasonalContext.season === 'winter' ? 'christmas' : seasonalContext.season;
  const currentSeasonLabel = seasonalContext.label;
  const { hobbies, activities, projects, chosenActivityIds, recommendationAnswers, updateRecommendationAnswers, addGeneratedIdeas, savedHobbies, saveHobby, addTask, updateProject, today } = useDillyDo();
  const [queries, setQueries] = useState<Record<Mode, string>>({ hobbies: '', activities: '' });
  const [mode, setMode] = useState<Mode>('hobbies');
  const [selectedHobby, setSelectedHobby] = useState<string | null>(null);
  const [selectedActivity, setSelectedActivity] = useState<string | null>(null);
  const [finderOpen, setFinderOpen] = useState(false);
  const [finderStep, setFinderStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, FinderOption>>({});
  const [finderResults, setFinderResults] = useState<string[] | null>(null);
  const [modeFilters, setModeFilters] = useState<Record<Mode, Filters>>({
    hobbies: { ...emptyFilters },
    activities: { ...emptyFilters },
  });
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [seasonalOpen, setSeasonalOpen] = useState(false);
  const [projectLinkTarget, setProjectLinkTarget] = useState<ProjectLinkTarget | null>(null);
  const query = queries[mode];
  const searchTerm = query.trim().toLowerCase();
  const filters = modeFilters[mode];
  const hasActiveFilters = Object.values(filters).some(value => !['All', 'Any', 'Either'].includes(value));
  const setFilter = (key: keyof Filters, value: string) => {
    setModeFilters(current => ({ ...current, [mode]: { ...current[mode], [key]: value } }));
    setShowAll(false);
  };
  const clearFilters = () => {
    setModeFilters(current => ({ ...current, [mode]: { ...emptyFilters } }));
    setShowAll(false);
  };

  const availableHobbies = useMemo(() => hobbies.filter(hobby => isIdeaAvailable(hobby, currentDate)), [hobbies, currentDate]);
  const availableActivities = useMemo(() => activities.filter(activity => isIdeaAvailable(activity, currentDate)), [activities, currentDate]);
  const generalHobbies = useMemo(() => availableHobbies.filter(hobby => !isSeasonalIdea(hobby)), [availableHobbies]);
  const generalActivities = useMemo(() => availableActivities.filter(activity => !isSeasonalIdea(activity)), [availableActivities]);
  const recommendationProfile = useMemo(() => buildRecommendationProfile(chosenActivityIds, generalHobbies, generalActivities, recommendationAnswers), [chosenActivityIds, generalHobbies, generalActivities, recommendationAnswers]);
  const filterOptions = useMemo(() => optionsFor(mode === 'hobbies' ? hobbies : activities), [mode, hobbies, activities]);
  const searchHobbies = useMemo(() => (searchTerm || hasActiveFilters ? availableHobbies : generalHobbies)
    .filter(hobby => (!searchTerm || searchableText(hobby).includes(searchTerm)) && matchesFilters(hobby, filters))
    .sort((a, b) => searchTerm ? searchRank(a, searchTerm) - searchRank(b, searchTerm) : 0),
    [availableHobbies, generalHobbies, searchTerm, hasActiveFilters, filters]);
  const searchActivities = useMemo(() => (searchTerm || hasActiveFilters ? availableActivities : generalActivities)
    .filter(activity => (!searchTerm || searchableText(activity).includes(searchTerm)) && matchesFilters(activity, filters))
    .sort((a, b) => searchTerm ? searchRank(a, searchTerm) - searchRank(b, searchTerm) : 0),
    [availableActivities, generalActivities, searchTerm, hasActiveFilters, filters]);
  const prioritizedHobbies = useMemo(() => searchTerm ? searchHobbies : prioritizeRecommendations(searchHobbies, 'hobbies', recommendationProfile, currentSeason), [searchTerm, searchHobbies, recommendationProfile, currentSeason]);
  const prioritizedActivities = useMemo(() => searchTerm ? searchActivities : prioritizeRecommendations(searchActivities, 'activities', recommendationProfile, currentSeason), [searchTerm, searchActivities, recommendationProfile, currentSeason]);
  const finderMatches = useMemo(() => finderResults
    ? finderResults.map(id => searchHobbies.find(hobby => hobby.id === id)).filter((hobby): hobby is Hobby => Boolean(hobby))
    : [], [finderResults, searchHobbies]);
  const showFinderResults = Boolean(finderResults && !searchTerm && !hasActiveFilters);
  const recommended = showFinderResults ? finderMatches : prioritizedHobbies;
  const visibleHobbies = recommended.slice(0, showAll || searchTerm ? recommended.length : 24);
  const visibleActivities = prioritizedActivities.slice(0, showAll || searchTerm ? prioritizedActivities.length : 24);
  const groupedHobbies = useMemo(() => groupByDaySection(visibleHobbies), [visibleHobbies]);
  const groupedActivities = useMemo(() => groupByDaySection(visibleActivities), [visibleActivities]);
  const showingPersonalizedRecommendations = chosenActivityIds.length > 0 && !showFinderResults && !searchTerm && !hasActiveFilters;
  const seasonalHobbies = availableHobbies.filter(hobby => isIdeaForSeason(hobby, seasonalContext.season));
  const seasonalActivities = availableActivities.filter(activity => isIdeaForSeason(activity, seasonalContext.season));
  const unavailableSavedHobbies = hobbies.filter(hobby => savedHobbies.includes(hobby.id) && !isIdeaAvailable(hobby, currentDate));
  const unfilteredSearchMatches = searchTerm
    ? (mode === 'hobbies' ? hobbies : activities).filter(item => searchableText(item).includes(searchTerm)).length
    : 0;
  const otherMode = mode === 'hobbies' ? 'activities' : 'hobbies';
  const otherModeSearchMatches = searchTerm
    ? (mode === 'hobbies' ? availableActivities : availableHobbies).filter(item => searchableText(item).includes(searchTerm)).length
    : 0;
  const switchMode = (nextMode: Mode, carrySearch = false) => {
    if (carrySearch && searchTerm) setQueries(current => ({ ...current, [nextMode]: query }));
    setMode(nextMode);
    setShowAll(false);
  };
  const chosen = availableHobbies.find(hobby => hobby.id === selectedHobby);
  const chosenActivity = availableActivities.find(activity => activity.id === selectedActivity);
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
      updateRecommendationAnswers(Object.fromEntries(Object.entries(nextAnswers).map(([key, answer]) => [key, answer.tags])));
      setFinderResults(scoreHobbies(generalHobbies, nextAnswers));
      setFinderOpen(false);
    } else {
      setFinderStep(step => step + 1);
    }
  };


  const addHobbyToPlan = (hobby: Hobby) => {
    if (!isIdeaAvailable(hobby)) return;
    addTask({ title: `Try ${hobby.name}`, date: today, time: 'Anytime', category: 'Hobby', priority: 'low', completed: false, notes: hobby.reason, image: hobby.image, doodle: hobby.image ? undefined : hobby.doodle, sourceType: 'catalog' });
    setSelectedHobby(null);
  };

  const openProjectPicker = (item: Hobby | Activity, kind: ProjectLinkTarget['kind']) => {
    if (!isIdeaAvailable(item)) return;
    setProjectLinkTarget({ kind, id: item.id, name: item.name });
  };

  const linkItemToProject = (project: Project) => {
    if (!projectLinkTarget) return;
    const item = [...availableHobbies, ...availableActivities].find(idea => idea.id === projectLinkTarget.id);
    if (!item || !isIdeaAvailable(item)) return;
    if (projectLinkTarget.kind === 'hobby') {
      if (!(project.relatedHobbyIds ?? []).includes(projectLinkTarget.id)) {
        updateProject(project.id, { relatedHobbyIds: [...(project.relatedHobbyIds ?? []), projectLinkTarget.id] });
      }
    } else if (!(project.relatedActivityIds ?? []).includes(projectLinkTarget.id)) {
      updateProject(project.id, { relatedActivityIds: [...(project.relatedActivityIds ?? []), projectLinkTarget.id] });
    }
    setProjectLinkTarget(null);
    setSelectedHobby(null);
    setSelectedActivity(null);
    Alert.alert('Added to project', `“${projectLinkTarget.name}” is linked to ${project.title}.`);
  };

  const startProjectForIdea = () => {
    if (!projectLinkTarget) return;
    const item = [...availableHobbies, ...availableActivities].find(idea => idea.id === projectLinkTarget.id);
    if (!item || !isIdeaAvailable(item)) return;
    const target = projectLinkTarget;
    setProjectLinkTarget(null);
    setSelectedHobby(null);
    setSelectedActivity(null);
    router.push(`/(hub)/create?projectGuidance=discover&ideaName=${encodeURIComponent(target.name)}&ideaId=${encodeURIComponent(target.id)}&ideaKind=${target.kind}` as never);
  };

  const tryIdea = async (item: Hobby | Activity) => {
    if (!isIdeaAvailable(item)) return;
    if (!isSignedIn) {
      setSelectedHobby(null);
      setSelectedActivity(null);
      router.push('/scrapbook' as never);
      return;
    }
    try {
      const entry = await createScrapbook(getToken, {
        activityId: item.id,
        title: item.name,
        category: item.category || categoryFor(item),
        triedOn: localDateKey(),
        notes: '',
        rating: null,
        location: '',
        tags: [],
        learned: '',
        tryAgain: null,
      });
      setSelectedHobby(null);
      setSelectedActivity(null);
      router.push({ pathname: '/scrapbook', params: { entryId: entry.id } } as never);
    } catch (error) {
      Alert.alert('Could not open your scrapbook', error instanceof Error ? error.message : 'Please try again when your account is connected.');
    }
  };

  return (<>
    <Screen>
      <Header eyebrow="DISCOVER" title="Find your next little thing." />
      <Text style={{ color: colors.foreground, fontWeight: '800', marginBottom: 7 }}>Search {mode}</Text>
      <Field value={query} onChangeText={value => setQueries(current => ({ ...current, [mode]: value }))} placeholder={`Find a ${mode === 'hobbies' ? 'hobby' : 'activity'} by name or keyword`} />
      {query ? <BubbleButton onPress={() => setQueries(current => ({ ...current, [mode]: '' }))} style={{ alignSelf: 'flex-end', marginBottom: 7 }}><Text style={{ color: colors.primary, fontWeight: '800' }}>Clear search</Text></BubbleButton> : null}
      <View style={[local.segment, { backgroundColor: colors.secondary }]}>
          {(['hobbies', 'activities'] as Mode[]).map(item => <BubbleButton key={item} accessibilityState={{ selected: mode === item }} onPress={() => switchMode(item)} style={[local.segmentButton, mode === item && { backgroundColor: colors.card }]}><Text style={{ color: mode === item ? colors.foreground : colors.secondaryForeground, fontWeight: '800' }}>{item[0].toUpperCase() + item.slice(1)}</Text></BubbleButton>)}
      </View>
       <BubbleButton onPress={() => setFiltersOpen(open => !open)} style={[local.filterToggle, { backgroundColor: colors.card, borderColor: colors.border }]}><Ionicons name="options-outline" size={18} color={colors.primary} /><Text style={{ color: colors.foreground, fontWeight: '800', marginLeft: 8 }}>{filtersOpen ? 'Hide filters' : 'Filter ideas'}</Text><Text style={{ color: colors.mutedForeground, marginLeft: 'auto', fontSize: 12 }}>{Object.values(filters).filter(value => !['All', 'Any', 'Either'].includes(value)).length || 'All'}</Text></BubbleButton>
       {filtersOpen && <View style={[local.filterPanel, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={{ color: colors.foreground, fontWeight: '800', marginBottom: 13 }}>Choose from {mode} in the catalog</Text>
          <FilterGroup label="Category" options={filterOptions.category} value={filters.category} onChange={category => setFilter('category', category)} />
          <FilterGroup label="Time" options={filterOptions.time} value={filters.time} onChange={time => setFilter('time', time)} />
          <FilterGroup label="Difficulty" options={filterOptions.difficulty} value={filters.difficulty} onChange={difficulty => setFilter('difficulty', difficulty)} />
          <FilterGroup label="Place" options={filterOptions.place} value={filters.place} onChange={place => setFilter('place', place)} />
          <FilterGroup label="Mood" options={filterOptions.mood} value={filters.mood} onChange={mood => setFilter('mood', mood)} />
          <BubbleButton onPress={clearFilters} style={local.clearFilters}><Text style={{ color: colors.primary, fontWeight: '800' }}>Clear {mode} filters</Text></BubbleButton>
       </View>}
        {searchTerm && otherModeSearchMatches > 0 && (mode === 'hobbies' ? recommended.length : prioritizedActivities.length) > 0
          ? <BubbleButton onPress={() => switchMode(otherMode, true)} style={[local.filterToggle, { borderColor: colors.border, backgroundColor: colors.secondary }]}>
              <Ionicons name="search-outline" size={18} color={colors.primary} />
              <Text style={{ color: colors.foreground, fontWeight: '800', marginLeft: 8 }}>Also see {otherModeSearchMatches} matching {otherMode}</Text>
              <Ionicons name="arrow-forward" size={17} color={colors.primary} style={{ marginLeft: 'auto' }} />
            </BubbleButton>
          : null}

        {!searchTerm && !hasActiveFilters ? <View style={local.seasonalArea}>
         <Card style={{ backgroundColor: colors.secondary, borderColor: colors.secondary }}>
           <Text style={[local.seasonalEyebrow, { color: colors.primary }]}>WHAT’S IN SEASON</Text>
            <Text style={[local.seasonalTitle, { color: colors.foreground }]}>Seasonal collections</Text>
            <Text style={{ color: colors.mutedForeground, marginTop: 5, lineHeight: 20 }}>{seasonalContext.atmosphere} Open {currentSeasonLabel} to keep timely ideas together and out of the everyday catalog.</Text>
            <View style={local.seasonButtons}>
              {seasonOrder.map(season => {
                const isCurrent = season === seasonalContext.season;
                const isOpen = isCurrent && seasonalOpen;
                return <BubbleButton
                  key={season}
                  accessibilityLabel={`${seasonLabels[season]} seasonal ideas${isCurrent ? '' : ', unavailable this month'}`}
                  accessibilityState={{ disabled: !isCurrent, expanded: isCurrent ? isOpen : undefined }}
                  disabled={!isCurrent}
                  onPress={() => setSeasonalOpen(open => !open)}
                  style={[local.seasonButton, { backgroundColor: isOpen ? colors.primary : colors.card, borderColor: isCurrent ? colors.primary : colors.border, opacity: isCurrent ? 1 : 0.55 }]}
                >
                  <Text style={{ color: isOpen ? colors.primaryForeground : isCurrent ? colors.primary : colors.mutedForeground, fontWeight: '900', fontSize: 12 }}>{seasonLabels[season]}</Text>
                  <Ionicons name={isOpen ? 'chevron-up' : isCurrent ? 'chevron-down' : 'lock-closed-outline'} size={14} color={isOpen ? colors.primaryForeground : isCurrent ? colors.primary : colors.mutedForeground} />
                </BubbleButton>;
              })}
            </View>
         </Card>
          {seasonalOpen ? <View style={local.seasonalCollection}>
            <Text style={[local.heading, { color: colors.foreground, marginTop: 2 }]}>{currentSeasonLabel} {mode === 'hobbies' ? 'hobbies' : 'activities'} · {mode === 'hobbies' ? seasonalHobbies.length : seasonalActivities.length}</Text>
            {mode === 'hobbies' ? <View style={local.hobbyGrid}>{seasonalHobbies.map(hobby => <HobbyCard key={hobby.id} hobby={hobby} colors={colors} saved={savedHobbies.includes(hobby.id)} onSave={() => saveHobby(hobby.id)} onOpen={() => setSelectedHobby(hobby.id)} />)}</View> : seasonalActivities.map(activity => <ActivityCard key={activity.id} activity={activity} colors={colors} onOpen={() => setSelectedActivity(activity.id)} onStart={() => addTask({ title: activity.name, date: today, time: 'Anytime', category: activity.category, priority: 'low', completed: false, notes: activity.description, image: activity.image })} />)}
            {(mode === 'hobbies' ? seasonalHobbies.length : seasonalActivities.length) === 0 ? <Card><Text style={{ color: colors.mutedForeground }}>No {currentSeasonLabel.toLowerCase()} ideas have been added yet.</Text></Card> : null}
          </View> : null}
       </View> : null}

      {mode === 'hobbies' ? <>
        {!searchTerm && !hasActiveFilters ? <Card style={{ backgroundColor: colors.accent, borderColor: colors.accent }}>
          <View style={styles.row}><Ionicons name="sparkles" size={25} color={colors.primary} /><View style={{ marginLeft: 12, flex: 1 }}><Text style={{ color: colors.foreground, fontSize: 17, fontWeight: '900' }}>Hobby Finder</Text><Text style={{ color: colors.mutedForeground, marginTop: 4 }}>Twelve tiny questions, then a short list matched to your energy, time, space, and interests.</Text></View></View>
           <BubbleButton onPress={beginFinder} style={[local.cta, { backgroundColor: colors.card }]}><Text style={{ color: colors.foreground, fontWeight: '800' }}>{Object.keys(recommendationAnswers).length ? 'Update my recommendation quiz' : 'Find my hobbies'}</Text><Ionicons name="arrow-forward" size={18} color={colors.primary} /></BubbleButton>
           {finderResults && <BubbleButton onPress={() => setFinderResults(null)} style={{ marginTop: 12 }}><Text style={{ color: colors.accentForeground, fontWeight: '700' }}>Clear quiz results</Text></BubbleButton>}
        </Card> : null}
          <Text style={[local.heading, { color: colors.foreground }]}>{searchTerm ? 'Hobby search results' : showFinderResults ? 'Your matches' : showingPersonalizedRecommendations ? 'Picked for you' : 'Hobbies'} · {recommended.length}</Text>
             {!searchTerm && !hasActiveFilters && !showFinderResults && <Text style={{ color: colors.mutedForeground, marginTop: -5, marginBottom: 12 }}>Everyday ideas stay here. Use the seasonal buttons above for {currentSeasonLabel.toLowerCase()} hobbies.</Text>}
         {showingPersonalizedRecommendations && <Text style={{ color: colors.mutedForeground, marginTop: -5, marginBottom: 12 }}>Based on your activity choices. Search or filter to explore beyond them.</Text>}
            {recommended.length === 0 ? <Card><Text style={{ color: colors.mutedForeground }}>{searchTerm ? `No hobbies match “${query.trim()}”${hasActiveFilters ? ' with these filters' : ''}.` : 'No matches yet. Try a broader search, clear a filter, or take the Hobby Finder quiz.'}</Text>{searchTerm && hasActiveFilters && unfilteredSearchMatches > 0 ? <BubbleButton onPress={clearFilters} style={{ marginTop: 10 }}><Text style={{ color: colors.primary, fontWeight: '800' }}>Clear filters to see {unfilteredSearchMatches} {unfilteredSearchMatches === 1 ? 'hobby' : 'hobbies'}</Text></BubbleButton> : null}{searchTerm && otherModeSearchMatches > 0 ? <BubbleButton onPress={() => switchMode(otherMode, true)} style={{ marginTop: 10 }}><Text style={{ color: colors.primary, fontWeight: '800' }}>See {otherModeSearchMatches} matching {otherMode}</Text></BubbleButton> : null}</Card> : searchTerm ? <View style={local.hobbyGrid}>{visibleHobbies.map(hobby => <HobbyCard key={hobby.id} hobby={hobby} colors={colors} saved={savedHobbies.includes(hobby.id)} onSave={() => saveHobby(hobby.id)} onOpen={() => setSelectedHobby(hobby.id)} />)}</View> : daySections.map(section => groupedHobbies[section.key].length ? <View key={section.key} style={local.daySection}><View style={local.daySectionHeading}><View style={[local.daySectionIcon, { backgroundColor: colors.secondary }]}><Ionicons name={sectionIcons[section.key]} size={20} color={colors.primary} /></View><View style={{ flex: 1 }}><Text style={[local.daySectionTitle, { color: colors.foreground }]}>{section.title} · {groupedHobbies[section.key].length}</Text><Text style={{ color: colors.mutedForeground, fontSize: 12, lineHeight: 17, marginTop: 2 }}>{section.subtitle}</Text></View></View><View style={local.hobbyGrid}>{groupedHobbies[section.key].map(hobby => <HobbyCard key={hobby.id} hobby={hobby} colors={colors} saved={savedHobbies.includes(hobby.id)} onSave={() => saveHobby(hobby.id)} onOpen={() => setSelectedHobby(hobby.id)} />)}</View></View> : null)}
          {!showFinderResults && !searchTerm && recommended.length > 24 && !showAll ? <BubbleButton onPress={() => setShowAll(true)} style={[local.showAll, { borderColor: colors.primary }]}><Text style={{ color: colors.primary, fontWeight: '900' }}>Show all {recommended.length} hobbies</Text></BubbleButton> : null}
      </> : <>
          <Text style={[local.heading, { color: colors.foreground }]}>{searchTerm ? 'Activity search results' : showingPersonalizedRecommendations ? 'Activities picked for you' : 'Activities'} · {prioritizedActivities.length}</Text>
             {!searchTerm && !hasActiveFilters && <Text style={{ color: colors.mutedForeground, marginTop: -5, marginBottom: 12 }}>Everyday ideas stay here. Use the seasonal buttons above for {currentSeasonLabel.toLowerCase()} activities.</Text>}
         {showingPersonalizedRecommendations && <Text style={{ color: colors.mutedForeground, marginTop: -5, marginBottom: 12 }}>Related to your activity choices. Search or filter to change the mix.</Text>}
          {prioritizedActivities.length === 0 ? <Card><Text style={{ color: colors.mutedForeground }}>{searchTerm ? `No activities match “${query.trim()}”${hasActiveFilters ? ' with these filters' : ''}.` : 'Nothing matched those filters. Try another category or clear the filters.'}</Text>{searchTerm && hasActiveFilters && unfilteredSearchMatches > 0 ? <BubbleButton onPress={clearFilters} style={{ marginTop: 10 }}><Text style={{ color: colors.primary, fontWeight: '800' }}>Clear filters to see {unfilteredSearchMatches} {unfilteredSearchMatches === 1 ? 'activity' : 'activities'}</Text></BubbleButton> : null}{searchTerm && otherModeSearchMatches > 0 ? <BubbleButton onPress={() => switchMode(otherMode, true)} style={{ marginTop: 10 }}><Text style={{ color: colors.primary, fontWeight: '800' }}>See {otherModeSearchMatches} matching {otherMode}</Text></BubbleButton> : null}</Card> : searchTerm ? visibleActivities.map(activity => <ActivityCard key={activity.id} activity={activity} colors={colors} onOpen={() => setSelectedActivity(activity.id)} onStart={() => addTask({ title: activity.name, date: today, time: 'Anytime', category: activity.category, priority: 'low', completed: false, notes: activity.description, image: activity.image, doodle: activity.image ? undefined : activity.doodle, sourceType: 'catalog' })} />) : daySections.map(section => groupedActivities[section.key].length ? <View key={section.key} style={local.daySection}><View style={local.daySectionHeading}><View style={[local.daySectionIcon, { backgroundColor: colors.secondary }]}><Ionicons name={sectionIcons[section.key]} size={20} color={colors.primary} /></View><View style={{ flex: 1 }}><Text style={[local.daySectionTitle, { color: colors.foreground }]}>{section.title} · {groupedActivities[section.key].length}</Text><Text style={{ color: colors.mutedForeground, fontSize: 12, lineHeight: 17, marginTop: 2 }}>{section.subtitle}</Text></View></View>{groupedActivities[section.key].map(activity => <ActivityCard key={activity.id} activity={activity} colors={colors} onOpen={() => setSelectedActivity(activity.id)} onStart={() => addTask({ title: activity.name, date: today, time: 'Anytime', category: activity.category, priority: 'low', completed: false, notes: activity.description, image: activity.image, doodle: activity.image ? undefined : activity.doodle, sourceType: 'catalog' })} />)}</View> : null)}
         {!searchTerm && prioritizedActivities.length > 24 && !showAll ? <BubbleButton onPress={() => setShowAll(true)} style={[local.showAll, { borderColor: colors.primary }]}><Text style={{ color: colors.primary, fontWeight: '900' }}>Show all {prioritizedActivities.length} activities</Text></BubbleButton> : null}
        </>}

        {mode === 'hobbies' && !searchTerm && !hasActiveFilters && unavailableSavedHobbies.length ? <View style={local.savedSeasonalArea}>
         <Text style={[local.heading, { color: colors.foreground }]}>Saved Activities · {unavailableSavedHobbies.length}</Text>
         <Text style={{ color: colors.mutedForeground, marginTop: -5, marginBottom: 12 }}>These ideas are out of season, but they stay saved for later.</Text>
         <View style={local.hobbyGrid}>{unavailableSavedHobbies.map(hobby => <HobbyCard key={hobby.id} hobby={hobby} colors={colors} saved onSave={() => saveHobby(hobby.id)} onOpen={() => setSelectedHobby(hobby.id)} />)}</View>
       </View> : null}

      {finderOpen && <View style={[local.finderPanel, { backgroundColor: colors.card, borderColor: colors.border }]}><View style={styles.row}><View style={{ flex: 1 }}><Text style={[local.finderEyebrow, { color: colors.primary }]}>QUESTION {finderStep + 1} OF {finderQuestions.length}</Text><Text style={[local.finderTitle, { color: colors.foreground }]}>{question.title}</Text></View><IconButton name="close" onPress={() => setFinderOpen(false)} /></View><Text style={{ color: colors.mutedForeground, marginTop: 7, lineHeight: 20 }}>{question.detail}</Text><View style={local.finderProgress}><View style={[local.finderProgressFill, { backgroundColor: colors.primary, width: `${((finderStep + 1) / finderQuestions.length) * 100}%` }]} /></View>{question.options.map(option => <BubbleButton key={option.value} onPress={() => chooseFinderOption(option)} style={[local.finderOption, { backgroundColor: colors.secondary }]}><Text style={{ color: colors.foreground, fontSize: 16, fontWeight: '800' }}>{option.label}</Text><Ionicons name="arrow-forward" size={18} color={colors.primary} /></BubbleButton>)}{finderStep > 0 && <BubbleButton onPress={() => setFinderStep(step => step - 1)} style={{ alignSelf: 'center', marginTop: 9 }}><Text style={{ color: colors.mutedForeground, fontWeight: '700' }}>Back</Text></BubbleButton>}</View>}
    </Screen>
    <Modal visible={Boolean(chosen || chosenActivity || projectLinkTarget)} transparent animationType="slide" onRequestClose={() => { setSelectedHobby(null); setSelectedActivity(null); setProjectLinkTarget(null); }}><View style={local.modalBackdrop}><View style={[local.modalSheet, { backgroundColor: colors.background }]}><ScrollView showsVerticalScrollIndicator={false}>
      {projectLinkTarget ? <ProjectPicker target={projectLinkTarget} projects={projects} colors={colors} onBack={() => setProjectLinkTarget(null)} onSelect={linkItemToProject} onCreate={startProjectForIdea} /> : null}
      {!projectLinkTarget && chosen ? <HobbyDetail hobby={chosen} colors={colors} saved={savedHobbies.includes(chosen.id)} onClose={() => setSelectedHobby(null)} onSave={() => saveHobby(chosen.id)} onAdd={() => addHobbyToPlan(chosen)} onAddToProject={() => openProjectPicker(chosen, 'hobby')} onTry={() => void tryIdea(chosen)} /> : null}
      {!projectLinkTarget && chosenActivity ? <ActivityDetail activity={chosenActivity} colors={colors} onClose={() => setSelectedActivity(null)} onAdd={() => { addTask({ title: chosenActivity.name, date: today, time: 'Anytime', category: chosenActivity.category, priority: 'low', completed: false, notes: chosenActivity.description, image: chosenActivity.image, doodle: chosenActivity.image ? undefined : chosenActivity.doodle, sourceType: 'catalog' }); setSelectedActivity(null); }} onAddToProject={() => openProjectPicker(chosenActivity, 'activity')} onTry={() => void tryIdea(chosenActivity)} /> : null}
    </ScrollView></View></View></Modal>
  </>);
}

function FilterGroup({ label, options, value, onChange }: { label: string; options: string[]; value: string; onChange: (value: string) => void }) {
  const colors = useColors();
  return <View style={local.filterGroup}><Text style={{ color: colors.mutedForeground, fontSize: 12, fontWeight: '800', marginBottom: 7 }}>{label}</Text><View style={local.filterOptions}>{options.map(option => <BubbleButton key={option} onPress={() => onChange(option)} style={[local.filterOption, { backgroundColor: value === option ? colors.primary : colors.secondary }]}><Text style={{ color: value === option ? colors.primaryForeground : colors.secondaryForeground, fontSize: 12, fontWeight: '800' }}>{option}</Text></BubbleButton>)}</View></View>;
}

function HobbyCard({ hobby, colors, saved, onSave, onOpen }: { hobby: Hobby; colors: ReturnType<typeof useColors>; saved: boolean; onSave: () => void; onOpen: () => void }) {
  const hasVisual = Boolean(hobby.doodle || hobby.image);
  return <Card style={local.visualCard}>
    {hasVisual ? <View><VisualImage source={hobby.image} doodle={hobby.doodle} style={local.heroImage} icon={hobby.icon as keyof typeof Ionicons.glyphMap} /><BubbleButton accessibilityLabel={`Save ${hobby.name}`} onPress={onSave} style={[local.heart, { backgroundColor: colors.card }]} hitSlop={8}><Ionicons name={saved ? 'heart' : 'heart-outline'} size={21} color={saved ? colors.primary : colors.foreground} /></BubbleButton></View> : null}
     <View style={[styles.row, hasVisual ? { marginTop: 15 } : undefined]}><View style={[local.icon, { backgroundColor: colors.secondary }]}><Ionicons name={hobby.icon as keyof typeof Ionicons.glyphMap} size={24} color={colors.primary} /></View><View style={{ flex: 1, marginLeft: 13 }}><Text style={[local.name, { color: colors.foreground }]}>{hobby.name}</Text><Text style={{ color: colors.mutedForeground, marginTop: 5, lineHeight: 20 }}>{hobby.reason}</Text><View style={local.pills}><Pill>{hobby.difficulty}</Pill><Pill>{hobby.time}</Pill><Pill>{hobby.cost}</Pill><Pill>{hobby.indoor ? 'Indoor' : 'Outdoor'}</Pill></View></View>{!hasVisual && <BubbleButton accessibilityLabel={`Save ${hobby.name}`} onPress={onSave} hitSlop={8}><Ionicons name={saved ? 'heart' : 'heart-outline'} size={23} color={saved ? colors.primary : colors.mutedForeground} /></BubbleButton>}</View>
    <BubbleButton onPress={onOpen} style={[local.detailLink, { borderColor: colors.border }]}><Text style={{ color: colors.primary, fontWeight: '900' }}>See the idea</Text><Ionicons name="arrow-forward" size={17} color={colors.primary} /></BubbleButton>
  </Card>;
}

function ProjectPicker({ target, projects, colors, onBack, onSelect, onCreate }: { target: ProjectLinkTarget; projects: Project[]; colors: ReturnType<typeof useColors>; onBack: () => void; onSelect: (project: Project) => void; onCreate: () => void }) {
  return <Card style={{ backgroundColor: colors.secondary, borderColor: colors.secondary }}>
    <View style={styles.row}><Text style={[local.detailTitle, { color: colors.foreground, marginLeft: 0 }]}>Add to a project</Text><IconButton name="arrow-back" accessibilityLabel="Back to idea details" onPress={onBack} color={colors.mutedForeground} /></View>
    <Text style={{ color: colors.mutedForeground, lineHeight: 21, marginTop: 7 }}>Choose where to keep “{target.name}”.</Text>
    {projects.length ? projects.map(project => {
      const alreadyLinked = (target.kind === 'hobby' ? project.relatedHobbyIds : project.relatedActivityIds)?.includes(target.id) ?? false;
      return <BubbleButton key={project.id} disabled={alreadyLinked} onPress={() => onSelect(project)} style={[local.projectChoice, { backgroundColor: alreadyLinked ? colors.accent : colors.card, opacity: alreadyLinked ? .75 : 1 }]}>
        <View style={{ flex: 1 }}><Text style={{ color: colors.foreground, fontWeight: '800' }}>{project.title}</Text><Text style={{ color: colors.mutedForeground, fontSize: 12, marginTop: 3 }}>{project.category ?? 'Personal'} · {project.status ?? 'active'}</Text></View>
        <Text style={{ color: alreadyLinked ? colors.mutedForeground : colors.primary, fontSize: 12, fontWeight: '800' }}>{alreadyLinked ? 'Already linked' : 'Choose'}</Text>
      </BubbleButton>;
    }) : <><Text style={{ color: colors.mutedForeground, lineHeight: 21, marginTop: 14 }}>You don’t have a project yet. Create one first, then come back to link this idea.</Text><BubbleButton onPress={onCreate} style={[local.startButton, { backgroundColor: colors.primary }]}><Text style={{ color: colors.primaryForeground, textAlign: 'center', fontWeight: '900' }}>Create a project</Text></BubbleButton></>}
  </Card>;
}

function HobbyDetail({ hobby, colors, saved, onClose, onSave, onAdd, onAddToProject, onTry }: { hobby: Hobby; colors: ReturnType<typeof useColors>; saved: boolean; onClose: () => void; onSave: () => void; onAdd: () => void; onAddToProject: () => void; onTry: () => void }) {
  const steps = hobby.instructions ?? ['Gather what you already have.', `Set a ${hobby.time.toLowerCase()} timer.`, 'Make the simplest version, without aiming for perfect.'];
  const isRecipe = /cook|bake|pizza|cookie|cinnamon|scrub/i.test(`${hobby.name} ${hobby.category ?? ''}`);
  return <Card style={{ backgroundColor: colors.secondary, borderColor: colors.secondary }}>
    {hobby.doodle || hobby.image ? <VisualImage source={hobby.image} doodle={hobby.doodle} style={local.detailImage} icon={hobby.icon as keyof typeof Ionicons.glyphMap} /> : null}
    <View style={[styles.row, hobby.doodle || hobby.image ? { marginTop: 15 } : undefined]}><Ionicons name={hobby.icon as keyof typeof Ionicons.glyphMap} size={28} color={colors.primary} /><Text style={[local.detailTitle, { color: colors.foreground }]}>{hobby.name}</Text><IconButton name="close-circle" onPress={onClose} color={colors.mutedForeground} /></View>
    <Text style={{ color: colors.mutedForeground, lineHeight: 21, marginTop: 10 }}>{hobby.reason}</Text>{hobby.details ? <Text style={{ color: colors.foreground, lineHeight: 21, marginTop: 12 }}>{hobby.details}</Text> : null}<View style={local.detailPills}><Pill>{hobby.time}</Pill><Pill>{hobby.difficulty}</Pill><Pill>{hobby.cost}</Pill><Pill>{hobby.indoor ? 'Indoor' : 'Outdoor'}</Pill></View>
    {hobby.materials?.length ? <><Text style={[local.stepHeading, { color: colors.foreground }]}>Materials & estimated price</Text><Text style={{ color: colors.foreground, lineHeight: 21 }}>{hobby.materials.map(material => `• ${material}`).join('\n')}</Text><Text style={{ color: colors.mutedForeground, marginTop: 6 }}>Estimated price: {hobby.cost}</Text></> : null}
    <Text style={[local.stepHeading, { color: colors.foreground }]}>{isRecipe ? 'Recipe & tutorial' : 'Step-by-step tutorial'}</Text><Text style={{ color: colors.foreground, lineHeight: 21 }}>{steps.map((step, index) => `${index + 1}. ${step}`).join('\n')}</Text>
     <BubbleButton onPress={onAddToProject} style={[local.startButton, { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border }]}><Text style={{ color: colors.foreground, textAlign: 'center', fontWeight: '900' }}>Add to project</Text></BubbleButton><View style={local.detailActions}><BubbleButton onPress={onAdd} style={[local.tryButton, { backgroundColor: colors.primary }]}><Text style={{ color: colors.primaryForeground, textAlign: 'center', fontWeight: '900' }}>Add to my schedule</Text></BubbleButton><BubbleButton onPress={onSave} style={[local.saveButton, { borderColor: colors.primary }]}><Ionicons name={saved ? 'heart' : 'heart-outline'} size={17} color={colors.primary} /><Text style={{ color: colors.primary, fontWeight: '800', marginLeft: 6 }}>{saved ? 'Saved' : 'Save'}</Text></BubbleButton></View><BubbleButton onPress={onTry} style={[local.startButton, { backgroundColor: colors.accent }]}><Text style={{ color: colors.foreground, textAlign: 'center', fontWeight: '900' }}>I tried this · add to my scrapbook</Text></BubbleButton>
  </Card>;
}

function ActivityCard({ activity, colors, onStart, onOpen }: { activity: Activity; colors: ReturnType<typeof useColors>; onStart: () => void; onOpen: () => void }) {
  const hasVisual = Boolean(activity.doodle || activity.image);
  return <Card style={local.activityCard}>{hasVisual ? <VisualImage source={activity.image} doodle={activity.doodle} style={local.heroImage} icon={activity.icon as keyof typeof Ionicons.glyphMap} /> : null}<Text numberOfLines={2} style={[local.name, { color: colors.foreground, marginTop: 12 }]}>{activity.name}</Text><Text numberOfLines={2} style={{ color: colors.mutedForeground, lineHeight: 18, marginTop: 5 }}>{activity.description}</Text><View style={local.pills}><Pill>{activity.time}</Pill><Pill>{activity.cost}</Pill></View><BubbleButton onPress={onOpen} style={[local.detailLink, { borderColor: colors.border }]}><Text style={{ color: colors.primary, fontWeight: '900' }}>See the idea</Text><Ionicons name="arrow-forward" size={17} color={colors.primary} /></BubbleButton><BubbleButton onPress={onStart} style={[local.startButton, { backgroundColor: colors.primary }]}><Text style={{ color: colors.primaryForeground, textAlign: 'center', fontWeight: '900' }}>Add to schedule</Text></BubbleButton></Card>;
}

function ActivityDetail({ activity, colors, onClose, onAdd, onAddToProject, onTry }: { activity: Activity; colors: ReturnType<typeof useColors>; onClose: () => void; onAdd: () => void; onAddToProject: () => void; onTry: () => void }) {
  const steps = activity.instructions ?? ['Choose the simplest version.', 'Gather what you already have.', 'Start with a short, low-pressure session.'];
  const isRecipe = /cook|bake|pizza|cookie|cinnamon|scrub/i.test(`${activity.name} ${activity.category}`);
  return <Card><VisualImage source={activity.image} doodle={activity.doodle} style={local.detailImage} /><View style={[styles.row, { marginTop: 14 }]}><Text style={[local.detailTitle, { color: colors.foreground }]}>{activity.name}</Text><IconButton name="close-circle" onPress={onClose} /></View><Text style={{ color: colors.mutedForeground, lineHeight: 21, marginTop: 9 }}>{activity.description}</Text>{activity.details ? <Text style={{ color: colors.foreground, lineHeight: 21, marginTop: 12 }}>{activity.details}</Text> : null}<Text style={[local.stepHeading, { color: colors.foreground }]}>Materials & estimated price</Text><Text style={{ color: colors.foreground, lineHeight: 21 }}>{(activity.materials ?? []).map(material => `• ${material}`).join('\n')}</Text><Text style={{ color: colors.mutedForeground, marginTop: 6 }}>Estimated price: {activity.cost}</Text><Text style={[local.stepHeading, { color: colors.foreground }]}>{isRecipe ? 'Recipe & tutorial' : 'Step-by-step tutorial'}</Text><Text style={{ color: colors.foreground, lineHeight: 22 }}>{steps.map((step, index) => `${index + 1}. ${step}`).join('\n')}</Text><BubbleButton onPress={onAddToProject} style={[local.startButton, { backgroundColor: colors.secondary }]}><Text style={{ color: colors.secondaryForeground, textAlign: 'center', fontWeight: '900' }}>Add to project</Text></BubbleButton><BubbleButton onPress={onAdd} style={[local.startButton, { backgroundColor: colors.primary }]}><Text style={{ color: colors.primaryForeground, textAlign: 'center', fontWeight: '900' }}>Add to my schedule</Text></BubbleButton><BubbleButton onPress={onTry} style={[local.startButton, { backgroundColor: colors.accent }]}><Text style={{ color: colors.foreground, textAlign: 'center', fontWeight: '900' }}>I tried this · add to my scrapbook</Text></BubbleButton></Card>;
}

const local = StyleSheet.create({
  segment: { flexDirection: 'row', gap: 4, padding: 4, borderRadius: 17, marginBottom: 10 },
  segmentButton: { flex: 1, paddingVertical: 11, borderRadius: 13, alignItems: 'center' },
  filterToggle: { minHeight: 45, borderWidth: 1, borderRadius: 15, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', marginBottom: 11 },
  filterPanel: { borderWidth: 1, borderRadius: 18, padding: 13, marginBottom: 12 },
  filterGroup: { marginBottom: 12 },
  filterOptions: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  filterOption: { paddingHorizontal: 10, paddingVertical: 8, borderRadius: 12 },
  clearFilters: { alignSelf: 'flex-start', paddingVertical: 5 },
  showAll: { borderWidth: 1.5, borderRadius: 15, padding: 14, alignItems: 'center', marginBottom: 12 },
  seasonalArea: { gap: 10, marginBottom: 12 },
  seasonalCollection: { gap: 10 },
  seasonButtons: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginTop: 14 },
  seasonButton: { minWidth: '47%', flexGrow: 1, minHeight: 42, borderWidth: 1, borderRadius: 13, paddingHorizontal: 11, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  seasonalEyebrow: { fontSize: 11, fontWeight: '900', letterSpacing: 1.1 },
  seasonalTitle: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 21, fontWeight: '800', marginTop: 4 },
  savedSeasonalArea: { marginTop: 4 },
  cta: { marginTop: 17, borderRadius: 14, padding: 13, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  heading: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 21, fontWeight: '800', marginTop: 11, marginBottom: 12 },
  daySection: { marginBottom: 18 },
  daySectionHeading: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 },
  daySectionIcon: { width: 40, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  daySectionTitle: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 18, fontWeight: '900' },
  hobbyGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  visualCard: { padding: 12, width: '100%', marginBottom: 0 },
  activityCard: { padding: 12, width: '100%' },
  heroImage: { width: '100%', height: 168, borderRadius: 17 },
  detailImage: { width: '100%', height: 190, borderRadius: 17 },
  heart: { position: 'absolute', right: 11, top: 11, width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  icon: { height: 47, width: 47, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  name: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 15, lineHeight: 19, fontWeight: '800' },
  pills: { flexDirection: 'row', gap: 6, marginTop: 12, flexWrap: 'wrap' },
  detailTitle: { fontFamily: 'PlayfairDisplay_700Bold', flex: 1, fontSize: 20, fontWeight: '900', marginLeft: 10 },
  detailPills: { flexDirection: 'row', gap: 6, marginTop: 13, flexWrap: 'wrap' },
  stepHeading: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 15, fontWeight: '900', marginTop: 15, marginBottom: 6 },
  detailActions: { flexDirection: 'row', gap: 9, marginTop: 16 },
  projectChoice: { minHeight: 58, borderRadius: 14, paddingHorizontal: 13, paddingVertical: 10, marginTop: 10, flexDirection: 'row', alignItems: 'center' },
  tryButton: { flex: 1, padding: 14, borderRadius: 14 },
  saveButton: { paddingHorizontal: 14, borderWidth: 1.5, borderRadius: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  detailLink: { marginTop: 15, paddingTop: 13, borderTopWidth: 1, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  startButton: { padding: 13, borderRadius: 14, marginTop: 15 },
  finderPanel: { borderWidth: 1, borderRadius: 22, padding: 18, marginBottom: 15 },
  finderEyebrow: { fontSize: 11, fontWeight: '900', letterSpacing: 1.1 },
  finderTitle: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 23, fontWeight: '900', marginTop: 6, lineHeight: 28 },
  finderProgress: { height: 6, backgroundColor: '#f3ebe7', borderRadius: 6, overflow: 'hidden', marginVertical: 18 },
  finderProgressFill: { height: 6, borderRadius: 6 },
  finderOption: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 15, borderRadius: 15, marginBottom: 9 },
  modalBackdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(25,20,20,.45)' },
  modalSheet: { maxHeight: '90%', borderTopLeftRadius: 26, borderTopRightRadius: 26, padding: 14, paddingBottom: 30 },
});
