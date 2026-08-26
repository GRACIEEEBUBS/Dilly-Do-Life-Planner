import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import React, { createContext, ReactNode, useContext, useEffect, useMemo, useState } from 'react';
import { ImageSourcePropType, Platform } from 'react-native';
import { SeasonalTag } from '../data/activityCatalog';
import { DoodleScene, getDoodleScene } from '../components/DoodleIllustration';
import { catalogImageFor } from '../data/catalogImages';

export type Task = {
  id: string;
  title: string;
  date: string;
  time?: string;
  endTime?: string;
  category: string;
  priority: 'low' | 'medium' | 'high';
  completed: boolean;
  notes?: string;
  repeat?: 'none' | 'daily' | 'weekly';
  reminder?: boolean;
  notificationId?: string;
  image?: ImageSourcePropType;
  doodle?: DoodleScene;
  createdAt?: string;
};
export type ProjectSubtask = { id: string; title: string; completed: boolean };
export type Project = {
  id: string;
  title: string;
  description: string;
  deadline?: string;
  priority?: 'low' | 'medium' | 'high';
  subtasks: ProjectSubtask[];
  createdAt?: string;
};
export type ImportantProject = {
  id: string;
  title: string;
  description: string;
  priority: 'top' | 'high' | 'normal';
  completed: boolean;
  sourceType: 'custom' | 'project' | 'hobby' | 'activity' | 'challenge';
  sourceId?: string;
  image?: ImageSourcePropType;
  doodle?: DoodleScene;
  order: number;
  createdAt?: string;
};
export type JournalEntry = { id: string; title: string; body: string; mood: string; date: string; tags?: string[] };
export type BucketItem = { id: string; title: string; category: string; completed: boolean; deadline?: string; notes?: string };
export type Hobby = {
  id: string; name: string; reason: string; difficulty: string; time: string; cost: string; icon: string; tags: string[]; indoor: boolean; group: boolean; category?: string;
  image?: ImageSourcePropType; doodle?: DoodleScene; materials?: string[]; instructions?: string[]; details?: string; beginnerFriendly?: boolean; relatedIds?: string[]; seasons?: SeasonalTag[];
};
export type Activity = {
  id: string; name: string; description: string; category: string; time: string; cost: string; indoor: boolean; group: boolean; icon: string;
  image?: ImageSourcePropType; doodle?: DoodleScene; materials?: string[]; instructions?: string[]; details?: string; difficulty?: string; beginnerFriendly?: boolean; tags?: string[]; relatedIds?: string[]; seasons?: SeasonalTag[];
};
export type RoutineStep = { id: string; title: string; minutes: number; completed: boolean; time?: string };
export type Routine = { id: string; name: string; wakeTime: string; reminder: boolean; notificationId?: string; stepNotificationIds?: string[]; steps: RoutineStep[] };
export type RecommendationAnswers = Record<string, string[]>;
export type FocusSettings = { enabled: boolean; minutes: number; message: string };
export type CustomPalette = {
  background: string; foreground: string; card: string; cardForeground: string; primary: string; primaryForeground: string;
  secondary: string; secondaryForeground: string; muted: string; mutedForeground: string; accent: string; accentForeground: string;
  destructive: string; destructiveForeground: string; border: string; input: string;
};
type State = {
  tasks: Task[]; projects: Project[]; importantProjects: ImportantProject[]; journal: JournalEntry[]; bucket: BucketItem[]; savedHobbies: string[];
  displayName: string; theme: string; routines: Routine[]; focusSettings: FocusSettings;
  customPalette?: CustomPalette;
  onboardingComplete: boolean; chosenActivityIds: string[];
  recommendationAnswers: RecommendationAnswers; generatedHobbies: Hobby[]; generatedActivities: Activity[];
};
const ThemeContext = createContext<{ theme: string; customPalette?: CustomPalette }>({ theme: 'classic' });

const key = 'dilly-do-state-v2';
const legacyKey = 'dilly-do-state-v1';
const today = new Date().toISOString().slice(0, 10);
export function getCategoryDoodle(category: string): DoodleScene {
  return getDoodleScene('', category);
}

if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
  });
}

const starter: State = {
  displayName: 'Gracie',
  theme: 'auto',
  tasks: [],
  projects: [],
  importantProjects: [],
  journal: [],
  bucket: [],
  savedHobbies: [],
  routines: [],
  focusSettings: { enabled: false, minutes: 25, message: 'A little quiet space for what matters.' },
  customPalette: undefined,
  onboardingComplete: false,
  chosenActivityIds: [],
  recommendationAnswers: {},
  generatedHobbies: [],
  generatedActivities: [],
};

const materialsFor = (name: string): string[] => {
  const value = name.toLowerCase();
  if (value.includes('pizza')) return ['Pizza dough or flour and yeast', 'Tomato sauce', 'Cheese', 'Favorite toppings', 'Baking tray'];
  if (value.includes('cookie')) return ['Flour', 'Butter', 'Sugar', 'Chocolate chips', 'Baking tray'];
  if (value.includes('cinnamon')) return ['Flour', 'Yeast', 'Butter', 'Cinnamon', 'Sugar'];
  if (value.includes('paint')) return ['Paper or canvas', 'Three paint colors', 'Brushes', 'Water cup', 'Paper towel'];
  if (value.includes('draw')) return ['Paper', 'Pencil', 'Eraser', 'Colored pencils or markers'];
  if (value.includes('garden') || value.includes('plant')) return ['Plant or seeds', 'Pot or garden space', 'Fresh soil', 'Water'];
  if (value.includes('puzzle')) return ['Jigsaw puzzle', 'Clear table', 'Small tray for pieces'];
  if (value.includes('bedazzl')) return ['Small item to decorate', 'Flat-back gems', 'Craft glue', 'Tweezers'];
  if (value.includes('sing')) return ['Phone or music player', 'Water', 'A comfortable space'];
  if (value.includes('guitar')) return ['Guitar', 'Tuner or tuning app', 'Pick (optional)', 'Music or chord sheet'];
  if (value.includes('song')) return ['Paper and pen', 'Voice memo app', 'Optional instrument'];
  if (value.includes('bird')) return ['Bird guide or app', 'Notebook', 'Binoculars (optional)'];
  if (value.includes('soap')) return ['Melt-and-pour soap base', 'Soap mold', 'Skin-safe scent', 'Microwave-safe jug'];
  if (value.includes('picnic')) return ['Blanket', 'Water', 'Simple snacks', 'Reusable bag'];
  if (value.includes('hike')) return ['Comfortable shoes', 'Water', 'Sun protection', 'Phone'];
  if (value.includes('paddle')) return ['Two paddles', 'Ball', 'Open safe space', 'Water'];
  if (value.includes('market')) return ['Reusable tote', 'Small budget', 'Water'];
  if (value.includes('thrift')) return ['Small budget', 'Reusable tote', 'A short wish list'];
  if (value.includes('room') || value.includes('style')) return ['Items already in the room', 'Cleaning cloth', 'Optional basket'];
  if (value.includes('makeup')) return ['Makeup you already own', 'Mirror', 'Makeup remover'];
  if (value.includes('nail')) return ['Nail file', 'Base coat', 'One polish color', 'Hand cream'];
  if (value.includes('slime')) return ['Kid-safe slime kit or recipe', 'Mixing bowl', 'Spoon', 'Sealed container'];
  if (value.includes('scrapbook')) return ['Notebook or scrapbook', 'Printed photos', 'Paper scraps', 'Glue stick', 'Scissors', 'Pens'];
  return ['A clear surface', 'Something to write with', 'Water'];
};
const makeHobby = (item: Omit<Hobby, 'image'>): Hobby => ({ ...item, image: catalogImageFor(item.name, item.category), materials: item.materials ?? materialsFor(item.name) });
const makeActivity = (item: Omit<Activity, 'image'>): Activity => ({ ...item, image: catalogImageFor(item.name, item.category), materials: item.materials ?? materialsFor(item.name) });

// Only show ideas with a matching user-provided image. New catalog content stays
// intentionally small until the user supplies the next set of references.
const curatedHobbies: Hobby[] = [
  makeHobby({ id: 'pizza-making', name: 'Pizza making', reason: 'Make a warm, hands-on meal from dough, sauce, cheese, and your favorite toppings.', difficulty: 'Medium', time: '90 min', cost: '$5–15', icon: 'restaurant-outline', tags: ['creative', 'indoor', 'making', 'practical'], indoor: true, group: true, materials: ['Pizza dough or flour and yeast', 'Tomato sauce', 'Cheese', 'Toppings'], instructions: ['Prepare the dough and toppings.', 'Stretch the dough and add sauce, cheese, and toppings.', 'Bake until golden and bubbling.'] }),
  makeHobby({ id: 'chocolate-chip-cookies', name: 'Chocolate chip cookies', reason: 'Bake a familiar favorite and make the kitchen smell wonderful.', difficulty: 'Easy', time: '45–60 min', cost: 'Under $10', icon: 'restaurant-outline', tags: ['creative', 'indoor', 'baking'], indoor: true, group: true, materials: ['Flour', 'Butter', 'Sugar', 'Chocolate chips'], instructions: ['Mix the dough.', 'Scoop onto a baking tray.', 'Bake until the edges are golden.'] }),
  makeHobby({ id: 'mini-painting', name: 'Mini painting', reason: 'Fill a small page with a simple striped or colorful painting.', difficulty: 'Easy', time: '20–45 min', cost: 'Under $10', icon: 'color-palette-outline', tags: ['creative', 'indoor', 'alone'], indoor: true, group: false, instructions: ['Choose three colors.', 'Paint simple stripes or shapes.', 'Let it dry and name your piece.'] }),
  makeHobby({ id: 'drawing', name: 'Drawing', reason: 'Practice expressive faces, flowers, or whatever catches your eye.', difficulty: 'Easy', time: '20–45 min', cost: 'Free', icon: 'brush-outline', tags: ['creative', 'indoor', 'alone'], indoor: true, group: false, instructions: ['Choose one reference.', 'Sketch lightly.', 'Add a few confident lines and colors.'] }),
  makeHobby({ id: 'gardening', name: 'Gardening', reason: 'Care for a plant and make a little growing space feel like yours.', difficulty: 'Easy', time: '30–90 min', cost: '$5–20', icon: 'leaf-outline', tags: ['practical', 'outdoor', 'long-term'], indoor: false, group: false, instructions: ['Choose a sunny spot.', 'Plant or repot one thing.', 'Water it and make a care note.'] }),
  makeHobby({ id: 'jigsaw-puzzles', name: 'Jigsaw puzzles', reason: 'Set up a colorful puzzle and enjoy one calm piece at a time.', difficulty: 'Easy', time: '30–120 min', cost: 'Under $20', icon: 'grid-outline', tags: ['calm', 'indoor', 'alone'], indoor: true, group: false, instructions: ['Separate edge pieces.', 'Build a small section by color.', 'Pause whenever you want.'] }),
  makeHobby({ id: 'bedazzling', name: 'Bedazzling', reason: 'Add gems and sparkle to one small item you already own.', difficulty: 'Easy', time: '30–60 min', cost: 'Under $10', icon: 'sparkles-outline', tags: ['creative', 'indoor', 'making'], indoor: true, group: false, instructions: ['Choose one small item.', 'Plan a simple pattern.', 'Attach gems carefully and let the glue set.'] }),
  makeHobby({ id: 'singing', name: 'Singing', reason: 'Warm up gently and sing a favorite song just for the joy of it.', difficulty: 'Easy', time: '15–30 min', cost: 'Free', icon: 'mic-outline', tags: ['music', 'indoor', 'alone'], indoor: true, group: false, instructions: ['Take a few easy breaths.', 'Hum through the melody.', 'Sing the chorus at a comfortable volume.'] }),
  makeHobby({ id: 'guitar', name: 'Guitar', reason: 'Practice a chord or a familiar song in a relaxed, no-pressure session.', difficulty: 'Easy', time: '15–30 min', cost: 'Free', icon: 'musical-notes-outline', tags: ['music', 'indoor', 'making'], indoor: true, group: false, instructions: ['Tune if needed.', 'Practice one comfortable chord.', 'Play along with a song you enjoy.'] }),
  makeHobby({ id: 'songwriting', name: 'Songwriting', reason: 'Turn a feeling, phrase, or tiny story into a chorus idea.', difficulty: 'Easy', time: '20–45 min', cost: 'Free', icon: 'create-outline', tags: ['music', 'creative', 'indoor'], indoor: true, group: false, instructions: ['Write one honest line.', 'Add a few sensory details.', 'Shape the strongest words into a chorus.'] }),
  makeHobby({ id: 'bird-reading', name: 'Bird watching', reason: 'Slow down with a bird guide and notice the birds around you.', difficulty: 'Easy', time: '20–60 min', cost: 'Free', icon: 'eye-outline', tags: ['nature', 'calm', 'outdoor'], indoor: false, group: false, instructions: ['Choose a quiet spot.', 'Look and listen for a few minutes.', 'Write down one bird or sound you noticed.'] }),
  makeHobby({ id: 'soap-making', name: 'Soap making', reason: 'Explore beautiful scents and shapes by making a small batch of soap.', difficulty: 'Medium', time: '60–90 min', cost: 'Under $20', icon: 'water-outline', tags: ['making', 'indoor', 'creative'], indoor: true, group: false, instructions: ['Choose a beginner melt-and-pour base.', 'Add a gentle scent or color.', 'Pour into a mold and let it set.'] }),
  makeHobby({ id: 'picnics', name: 'Picnics', reason: 'Pack a few favorite snacks and make an ordinary meal feel special outside.', difficulty: 'Easy', time: '60–90 min', cost: 'Under $10', icon: 'basket-outline', tags: ['outdoor', 'social', 'food'], indoor: false, group: true, instructions: ['Pack simple food and water.', 'Choose a comfortable spot.', 'Put your phone away for the first ten minutes.'] }),
  makeHobby({ id: 'hiking', name: 'Hiking', reason: 'Take a scenic walk at your own pace and enjoy a change of view.', difficulty: 'Easy', time: '60–120 min', cost: 'Free', icon: 'walk-outline', tags: ['outdoor', 'movement', 'nature'], indoor: false, group: true, instructions: ['Choose a safe, familiar route.', 'Bring water and check the weather.', 'Walk at a pace that feels comfortable.'] }),
  makeHobby({ id: 'beach-paddle', name: 'Beach paddle', reason: 'Play a lighthearted paddle game outside with a friend.', difficulty: 'Easy', time: '30–60 min', cost: 'Under $20', icon: 'football-outline', tags: ['outdoor', 'movement', 'social'], indoor: false, group: true, instructions: ['Choose an open safe space.', 'Start with gentle taps.', 'Keep the game easy and playful.'] }),
  makeHobby({ id: 'farmers-market', name: 'Farmers markets', reason: 'Browse fresh produce, flowers, and small local finds at a relaxed pace.', difficulty: 'Easy', time: '30–60 min', cost: 'Under $20', icon: 'cart-outline', tags: ['outdoor', 'food', 'social'], indoor: false, group: true, instructions: ['Bring a reusable bag.', 'Choose one new thing to try.', 'Enjoy a slow lap before buying anything.'] }),
  makeHobby({ id: 'thrifting', name: 'Thrifting', reason: 'Look for one useful or joyful secondhand find without rushing.', difficulty: 'Easy', time: '60–90 min', cost: 'Under $20', icon: 'shirt-outline', tags: ['outdoor', 'social', 'creative'], indoor: false, group: true, instructions: ['Set a small budget.', 'Look for one specific item.', 'Leave it behind if it is not a clear yes.'] }),
  makeHobby({ id: 'cinnamon-rolls', name: 'Cinnamon rolls', reason: 'Bake a soft, cozy treat and enjoy the little ritual of making it.', difficulty: 'Medium', time: '90 min', cost: 'Under $10', icon: 'restaurant-outline', tags: ['baking', 'indoor', 'food'], indoor: true, group: true, instructions: ['Prepare the dough.', 'Roll with cinnamon and sugar.', 'Bake until golden and share while warm.'] }),
  makeHobby({ id: 'room-styling', name: 'Room styling', reason: 'Make one corner of your space feel calmer, warmer, or more like you.', difficulty: 'Easy', time: '30–60 min', cost: 'Free', icon: 'home-outline', tags: ['home', 'creative', 'indoor'], indoor: true, group: false, instructions: ['Choose one small corner.', 'Move only what you need to.', 'Add one cozy detail and stop there.'] }),
  makeHobby({ id: 'makeup-play', name: 'Makeup play', reason: 'Try a soft new makeup look with no pressure to make it perfect.', difficulty: 'Easy', time: '20–45 min', cost: 'Free', icon: 'color-palette-outline', tags: ['self-care', 'creative', 'indoor'], indoor: true, group: false, instructions: ['Choose one feature to focus on.', 'Try a color or technique gently.', 'Remove everything comfortably afterward.'] }),
  makeHobby({ id: 'nail-care', name: 'Nail care', reason: 'Give yourself a calm manicure moment with colors you already enjoy.', difficulty: 'Easy', time: '30–45 min', cost: 'Under $10', icon: 'hand-left-outline', tags: ['self-care', 'indoor'], indoor: true, group: false, instructions: ['Shape and clean your nails.', 'Apply a base and one color.', 'Let them dry fully before moving on.'] }),
  makeHobby({ id: 'slime', name: 'Slime', reason: 'Make a glossy, stretchy sensory project and enjoy the texture.', difficulty: 'Easy', time: '20–45 min', cost: 'Under $10', icon: 'beaker-outline', tags: ['sensory', 'indoor', 'making'], indoor: true, group: false, instructions: ['Use a kid-safe recipe or kit.', 'Mix slowly until it comes together.', 'Store it in a sealed container.'] }),
  makeHobby({ id: 'scrapbooking', name: 'Scrapbooking', reason: 'Turn photos, paper scraps, and little memories into a page you can keep.', difficulty: 'Easy', time: '30–90 min', cost: 'Under $10', icon: 'albums-outline', tags: ['creative', 'indoor', 'memories'], indoor: true, group: false, instructions: ['Choose one memory or tiny theme.', 'Arrange photos and paper before gluing.', 'Add a date and a few honest words.'] }),
];

const curatedActivities: Activity[] = [
  makeActivity({ id: 'make-pizza', name: 'Make pizza from scratch', description: 'Prepare dough, add your favorite toppings, and share a warm meal.', category: 'Cooking', time: '90 min', cost: '$5–15', indoor: true, group: true, icon: 'restaurant-outline', materials: ['Dough', 'Sauce', 'Cheese', 'Toppings'], instructions: ['Prepare the dough and toppings.', 'Build a simple pizza.', 'Bake until golden and bubbling.'] }),
  makeActivity({ id: 'bake-cookies', name: 'Bake chocolate chip cookies', description: 'Make a tray of soft, chocolatey cookies with a little sprinkle of salt.', category: 'Cooking', time: '45–60 min', cost: 'Under $10', indoor: true, group: true, icon: 'restaurant-outline', materials: ['Flour', 'Butter', 'Sugar', 'Chocolate chips'], instructions: ['Mix the dough.', 'Scoop onto a tray.', 'Bake until golden at the edges.'] }),
  makeActivity({ id: 'paint-stripes', name: 'Paint colorful stripes', description: 'Make a bright striped painting with a few colors and no perfect plan.', category: 'Creative', time: '20–45 min', cost: 'Under $10', indoor: true, group: false, icon: 'color-palette-outline', instructions: ['Choose three colors.', 'Paint stripes or simple shapes.', 'Let it dry and give it a name.'] }),
  makeActivity({ id: 'draw-a-face', name: 'Draw an expressive face', description: 'Try a loose portrait with bold hair, features, and a few favorite colors.', category: 'Creative', time: '20–45 min', cost: 'Free', indoor: true, group: false, icon: 'brush-outline', instructions: ['Sketch the face lightly.', 'Add expressive hair and features.', 'Finish with a few confident colors.'] }),
  makeActivity({ id: 'plant-a-garden', name: 'Plant something', description: 'Put one plant into fresh soil and make a tiny garden care plan.', category: 'Outdoors', time: '30–60 min', cost: '$5–20', indoor: false, group: false, icon: 'leaf-outline', instructions: ['Choose a plant and sunny spot.', 'Set it into fresh soil.', 'Water it and note its next care day.'] }),
  makeActivity({ id: 'puzzle-time', name: 'Start a jigsaw puzzle', description: 'Set out a colorful puzzle and build one satisfying section.', category: 'Relax', time: '30–90 min', cost: 'Under $20', indoor: true, group: false, icon: 'grid-outline', instructions: ['Separate edge pieces.', 'Choose one color area.', 'Build a small section before taking a break.'] }),
  makeActivity({ id: 'bedazzle-an-item', name: 'Bedazzle one small item', description: 'Use gems and sparkle to decorate one small item you already own.', category: 'Creative', time: '30–60 min', cost: 'Under $10', indoor: true, group: false, icon: 'sparkles-outline', instructions: ['Choose one small item.', 'Plan a simple gem pattern.', 'Attach the gems carefully.'] }),
  makeActivity({ id: 'sing-a-favorite', name: 'Sing a favorite song', description: 'Warm up gently, then sing a favorite chorus at a comfortable volume.', category: 'Music', time: '15–30 min', cost: 'Free', indoor: true, group: false, icon: 'mic-outline', instructions: ['Take a few easy breaths.', 'Hum through the melody.', 'Sing the chorus for fun.'] }),
  makeActivity({ id: 'guitar-practice', name: 'Practice guitar', description: 'Practice one chord or familiar song in a relaxed session.', category: 'Music', time: '15–30 min', cost: 'Free', indoor: true, group: false, icon: 'musical-notes-outline', instructions: ['Tune if needed.', 'Practice one chord.', 'Play along with a song you enjoy.'] }),
  makeActivity({ id: 'write-a-song', name: 'Write a song', description: 'Turn one honest line into a tiny chorus or verse.', category: 'Music', time: '20–45 min', cost: 'Free', indoor: true, group: false, icon: 'create-outline', instructions: ['Write one honest line.', 'Add a few sensory details.', 'Shape the strongest words into a chorus.'] }),
  makeActivity({ id: 'read-about-birds', name: 'Read about local birds', description: 'Take a guide outside and identify one bird or bird call.', category: 'Nature', time: '20–45 min', cost: 'Free', indoor: false, group: false, icon: 'eye-outline', instructions: ['Choose a quiet spot.', 'Look and listen carefully.', 'Note one bird you recognized.'] }),
  makeActivity({ id: 'make-soap', name: 'Make a small soap', description: 'Pour a beginner-friendly soap mold with a scent you love.', category: 'Making', time: '60–90 min', cost: 'Under $20', indoor: true, group: false, icon: 'water-outline', instructions: ['Choose a melt-and-pour base.', 'Add scent or color.', 'Pour and let it set fully.'] }),
  makeActivity({ id: 'pack-a-picnic', name: 'Pack a picnic', description: 'Turn a simple snack into a slow meal outside.', category: 'Outdoors', time: '60–90 min', cost: 'Under $10', indoor: false, group: true, icon: 'basket-outline', instructions: ['Pack simple food and water.', 'Choose a comfortable spot.', 'Enjoy the first ten minutes without your phone.'] }),
  makeActivity({ id: 'take-a-hike', name: 'Take a scenic hike', description: 'Walk a safe route and enjoy a change of view at your own pace.', category: 'Outdoors', time: '60–120 min', cost: 'Free', indoor: false, group: true, icon: 'walk-outline', instructions: ['Choose a safe route.', 'Bring water and check the weather.', 'Turn back whenever you need to.'] }),
  makeActivity({ id: 'play-paddle', name: 'Play beach paddle', description: 'Start a gentle paddle game with a friend in an open space.', category: 'Movement', time: '30–60 min', cost: 'Under $20', indoor: false, group: true, icon: 'football-outline', instructions: ['Choose an open safe space.', 'Start with gentle taps.', 'Keep it playful.'] }),
  makeActivity({ id: 'visit-market', name: 'Visit a farmers market', description: 'Browse local produce, flowers, and small finds at a relaxed pace.', category: 'Outdoors', time: '30–60 min', cost: 'Under $20', indoor: false, group: true, icon: 'cart-outline', instructions: ['Bring a reusable bag.', 'Choose one new thing to try.', 'Take a slow lap before buying.'] }),
  makeActivity({ id: 'thrift-one-thing', name: 'Thrift one thing', description: 'Look for one useful secondhand find with a small budget.', category: 'Social', time: '60–90 min', cost: 'Under $20', indoor: false, group: true, icon: 'shirt-outline', instructions: ['Set a budget.', 'Choose one item to look for.', 'Leave it behind if it is not a clear yes.'] }),
  makeActivity({ id: 'bake-cinnamon-rolls', name: 'Bake cinnamon rolls', description: 'Make soft cinnamon rolls and enjoy them warm from the oven.', category: 'Cooking', time: '90 min', cost: 'Under $10', indoor: true, group: true, icon: 'restaurant-outline', instructions: ['Prepare the dough.', 'Roll with cinnamon and sugar.', 'Bake until golden.'] }),
  makeActivity({ id: 'style-a-corner', name: 'Style one room corner', description: 'Make one little corner of your space feel warm and personal.', category: 'Home', time: '30–60 min', cost: 'Free', indoor: true, group: false, icon: 'home-outline', instructions: ['Choose one corner.', 'Move only what helps.', 'Add one cozy detail and stop.'] }),
  makeActivity({ id: 'try-a-makeup-look', name: 'Try a makeup look', description: 'Experiment with one soft color or technique just for yourself.', category: 'Self-care', time: '20–45 min', cost: 'Free', indoor: true, group: false, icon: 'color-palette-outline', instructions: ['Choose one feature.', 'Try one gentle change.', 'Remove everything comfortably afterward.'] }),
  makeActivity({ id: 'slow-nail-care', name: 'Do slow nail care', description: 'Give yourself a calm manicure with a color you already enjoy.', category: 'Self-care', time: '30–45 min', cost: 'Under $10', indoor: true, group: false, icon: 'hand-left-outline', instructions: ['Shape and clean your nails.', 'Apply a base and one color.', 'Let them dry fully.'] }),
  makeActivity({ id: 'make-slime', name: 'Make slime', description: 'Mix a glossy, stretchy sensory project with a kid-safe recipe or kit.', category: 'Making', time: '20–45 min', cost: 'Under $10', indoor: true, group: false, icon: 'beaker-outline', instructions: ['Use a kid-safe recipe or kit.', 'Mix slowly until it comes together.', 'Store it sealed.'] }),
  makeActivity({ id: 'make-a-scrapbook-page', name: 'Make a scrapbook page', description: 'Build one memory page from photos, paper scraps, and a few words.', category: 'Creative', time: '30–90 min', cost: 'Under $10', indoor: true, group: false, icon: 'albums-outline', instructions: ['Choose one memory or theme.', 'Arrange photos and paper first.', 'Glue everything down and add the date.'] }),
];

type ContextValue = State & {
  loading: boolean; today: string; hobbies: Hobby[]; activities: Activity[]; notificationSupported: boolean;
  addTask: (task: Omit<Task, 'id'>) => string; updateTask: (id: string, task: Partial<Omit<Task, 'id'>>) => void; toggleTask: (id: string) => void; deleteTask: (id: string) => void; duplicateTask: (id: string) => void;
  addProject: (title: string, description: string, subtasks?: string[]) => void; updateProject: (id: string, project: Partial<Omit<Project, 'id'>>) => void; deleteProject: (id: string) => void; addSubtask: (projectId: string, title: string) => void; toggleSubtask: (projectId: string, subtaskId: string) => void;
  addImportantProject: (project: Omit<ImportantProject, 'id' | 'order' | 'createdAt'>) => string; updateImportantProject: (id: string, project: Partial<Omit<ImportantProject, 'id'>>) => void; toggleImportantProject: (id: string) => void; deleteImportantProject: (id: string) => void; moveImportantProject: (id: string, direction: 'up' | 'down') => void;
  addJournal: (entry: Omit<JournalEntry, 'id'>) => void; deleteJournal: (id: string) => void; toggleBucket: (id: string) => void; addBucket: (title: string) => void; deleteBucket: (id: string) => void; saveHobby: (id: string) => void; setDisplayName: (name: string) => void; setTheme: (theme: string) => void; setCustomPalette: (palette: CustomPalette) => void;
  addRoutine: (name: string, wakeTime: string) => string; updateRoutine: (id: string, routine: Partial<Omit<Routine, 'id'>>) => void; deleteRoutine: (id: string) => void; addRoutineStep: (routineId: string, title: string, minutes: number, time?: string) => void; toggleRoutineStep: (routineId: string, stepId: string) => void; setFocusSettings: (settings: Partial<FocusSettings>) => void;
  requestNotificationPermission: () => Promise<boolean>; scheduleTaskReminder: (task: Task) => Promise<boolean>; cancelTaskReminder: (task: Task) => Promise<void>; scheduleRoutineReminder: (routine: Routine) => Promise<boolean>; cancelRoutineReminder: (routine: Routine) => Promise<void>;
  completeOnboarding: (ids: string[]) => void; updateActivityChoices: (ids: string[]) => void; updateRecommendationAnswers: (answers: RecommendationAnswers) => void; addGeneratedIdeas: (hobbies: Hobby[], activities: Activity[]) => void;
  generateCrazyDay: () => Activity[];
};
const Ctx = createContext<ContextValue | null>(null);
const id = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

function notificationTrigger(date: string, time: string | undefined, repeat: Task['repeat']): Notifications.NotificationTriggerInput | null {
  if (!time || time === 'Anytime' || !/^\d{1,2}:\d{2}$/.test(time)) return null;
  const [hours, minutes] = time.split(':').map(Number);
  if (repeat === 'daily') return { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: hours, minute: minutes };
  if (repeat === 'weekly') {
    const weekday = new Date(`${date}T12:00:00`).getDay() + 1;
    return { type: Notifications.SchedulableTriggerInputTypes.WEEKLY, weekday, hour: hours, minute: minutes };
  }
  const target = new Date(`${date}T${time}:00`);
  return target.getTime() > Date.now() ? { type: Notifications.SchedulableTriggerInputTypes.DATE, date: target } : null;
}

export function DillyDoProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(starter);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const restore = async () => {
      try {
        const [current, legacy] = await Promise.all([AsyncStorage.getItem(key), AsyncStorage.getItem(legacyKey)]);
        const raw = current ?? legacy;
        if (raw) {
          const saved = JSON.parse(raw) as Partial<State>;
          const restoredTasks = (Array.isArray(saved.tasks) ? saved.tasks : []).map(task => ({
            ...task,
            doodle: task.doodle ?? getDoodleScene(task.title, task.category),
            image: task.doodle ? undefined : task.image,
          }));
          setState({ ...starter, ...saved, tasks: restoredTasks, projects: Array.isArray(saved.projects) ? saved.projects : [], importantProjects: (Array.isArray(saved.importantProjects) ? saved.importantProjects : []).map((project, index) => ({ ...project, order: project.order ?? index })), journal: Array.isArray(saved.journal) ? saved.journal : [], bucket: Array.isArray(saved.bucket) ? saved.bucket : [], savedHobbies: Array.isArray(saved.savedHobbies) ? saved.savedHobbies : [], routines: Array.isArray(saved.routines) ? saved.routines : [], focusSettings: saved.focusSettings ?? starter.focusSettings, onboardingComplete: saved.onboardingComplete ?? false, chosenActivityIds: Array.isArray(saved.chosenActivityIds) ? saved.chosenActivityIds : [], recommendationAnswers: saved.recommendationAnswers ?? {}, generatedHobbies: Array.isArray(saved.generatedHobbies) ? saved.generatedHobbies : [], generatedActivities: Array.isArray(saved.generatedActivities) ? saved.generatedActivities : [] });
        }
      } catch (error) {
        console.warn('Dilly Do could not restore saved data and started safely.', error);
        setState(starter);
      } finally {
        setLoading(false);
      }
    };
    restore();
  }, []);
  useEffect(() => {
    if (!loading) AsyncStorage.setItem(key, JSON.stringify(state)).catch(error => console.warn('Dilly Do could not save the latest change.', error));
  }, [state, loading]);
  const update = (fn: (s: State) => State) => setState(s => fn(s));

  const requestNotificationPermission = async () => {
    if (Platform.OS === 'web') return false;
    if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync('reminders', { name: 'Dilly Do reminders', importance: Notifications.AndroidImportance.DEFAULT });
    const permission = await Notifications.getPermissionsAsync();
    if (permission.granted) return true;
    return (await Notifications.requestPermissionsAsync()).granted;
  };
  const cancelTaskReminder = async (task: Task) => {
    if (Platform.OS !== 'web' && task.notificationId) await Notifications.cancelScheduledNotificationAsync(task.notificationId);
    if (task.notificationId) update(s => ({ ...s, tasks: s.tasks.map(item => item.id === task.id ? { ...item, notificationId: undefined } : item) }));
  };
  const scheduleTaskReminder = async (task: Task) => {
    if (!(await requestNotificationPermission())) return false;
    const trigger = notificationTrigger(task.date, task.time, task.repeat);
    if (!trigger) return false;
    if (task.notificationId) await Notifications.cancelScheduledNotificationAsync(task.notificationId);
    const notificationId = await Notifications.scheduleNotificationAsync({ content: { title: `Time for ${task.title}`, body: 'Your next planned task is ready. Wrap up what you are doing and move on when you are ready.', data: { taskId: task.id }, sound: 'default' }, trigger });
    update(s => ({ ...s, tasks: s.tasks.map(item => item.id === task.id ? { ...item, notificationId } : item) }));
    return true;
  };
  const cancelRoutineReminder = async (routine: Routine) => {
    if (Platform.OS !== 'web' && routine.notificationId) await Notifications.cancelScheduledNotificationAsync(routine.notificationId);
    if (Platform.OS !== 'web') await Promise.all((routine.stepNotificationIds ?? []).map(notificationId => Notifications.cancelScheduledNotificationAsync(notificationId)));
    if (routine.notificationId || routine.stepNotificationIds?.length) update(s => ({ ...s, routines: s.routines.map(item => item.id === routine.id ? { ...item, notificationId: undefined, stepNotificationIds: [] } : item) }));
  };
  const scheduleRoutineReminder = async (routine: Routine) => {
    if (!(await requestNotificationPermission()) || !/^\d{1,2}:\d{2}$/.test(routine.wakeTime)) return false;
    const [hour, minute] = routine.wakeTime.split(':').map(Number);
    const priorIds = [routine.notificationId, ...(routine.stepNotificationIds ?? [])].filter((notificationId): notificationId is string => Boolean(notificationId));
    await Promise.all(priorIds.map(notificationId => Notifications.cancelScheduledNotificationAsync(notificationId)));
    const notificationId = await Notifications.scheduleNotificationAsync({ content: { title: routine.name, body: routine.steps[0] ? `Begin with ${routine.steps[0].title}. We will remind you when it is time for each next step.` : 'Your gentle morning routine is ready.', data: { routineId: routine.id }, sound: 'default' }, trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour, minute } });
    const stepNotificationIds: string[] = [];
    for (const step of routine.steps.slice(1)) {
      if (!step.time || !/^\d{1,2}:\d{2}$/.test(step.time)) continue;
      const [stepHour, stepMinute] = step.time.split(':').map(Number);
      stepNotificationIds.push(await Notifications.scheduleNotificationAsync({ content: { title: `Next: ${step.title}`, body: `It is time to move on to the next step in ${routine.name}.`, data: { routineId: routine.id, stepId: step.id }, sound: 'default' }, trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: stepHour, minute: stepMinute } }));
    }
    update(s => ({ ...s, routines: s.routines.map(item => item.id === routine.id ? { ...item, notificationId, stepNotificationIds } : item) }));
    return true;
  };

  const value = useMemo<ContextValue>(() => ({
    ...state, loading, today, hobbies: curatedHobbies, activities: curatedActivities, notificationSupported: Platform.OS !== 'web',
    addTask: task => { const taskId = id(); update(s => ({ ...s, tasks: [...s.tasks, { ...task, id: taskId, createdAt: task.createdAt ?? new Date().toISOString() }] })); return taskId; },
    updateTask: (taskId, task) => update(s => ({ ...s, tasks: s.tasks.map(item => item.id === taskId ? { ...item, ...task } : item) })),
    toggleTask: taskId => update(s => ({ ...s, tasks: s.tasks.map(item => item.id === taskId ? { ...item, completed: !item.completed } : item) })),
    deleteTask: taskId => update(s => ({ ...s, tasks: s.tasks.filter(item => item.id !== taskId) })),
    duplicateTask: taskId => update(s => { const original = s.tasks.find(task => task.id === taskId); return original ? { ...s, tasks: [...s.tasks, { ...original, id: id(), title: `${original.title} (copy)`, completed: false, notificationId: undefined, createdAt: new Date().toISOString() }] } : s; }),
    addProject: (title, description, subtasks = []) => update(s => ({ ...s, projects: [...s.projects, { id: id(), title, description, subtasks: subtasks.map(step => ({ id: id(), title: step, completed: false })), createdAt: new Date().toISOString() }] })),
    updateProject: (projectId, project) => update(s => ({ ...s, projects: s.projects.map(item => item.id === projectId ? { ...item, ...project } : item) })),
    deleteProject: projectId => update(s => ({ ...s, projects: s.projects.filter(item => item.id !== projectId) })),
    addSubtask: (projectId, title) => update(s => ({ ...s, projects: s.projects.map(project => project.id === projectId ? { ...project, subtasks: [...project.subtasks, { id: id(), title, completed: false }] } : project) })),
    toggleSubtask: (projectId, subtaskId) => update(s => ({ ...s, projects: s.projects.map(project => project.id === projectId ? { ...project, subtasks: project.subtasks.map(step => step.id === subtaskId ? { ...step, completed: !step.completed } : step) } : project) })),
    addImportantProject: project => {
      const projectId = id();
      update(s => ({ ...s, importantProjects: [...s.importantProjects, { ...project, id: projectId, order: s.importantProjects.length, createdAt: new Date().toISOString() }] }));
      return projectId;
    },
    updateImportantProject: (projectId, project) => update(s => ({ ...s, importantProjects: s.importantProjects.map(item => item.id === projectId ? { ...item, ...project } : item) })),
    toggleImportantProject: projectId => update(s => ({ ...s, importantProjects: s.importantProjects.map(item => item.id === projectId ? { ...item, completed: !item.completed } : item) })),
    deleteImportantProject: projectId => update(s => ({ ...s, importantProjects: s.importantProjects.filter(item => item.id !== projectId).map((item, order) => ({ ...item, order })) })),
    moveImportantProject: (projectId, direction) => update(s => {
      const ordered = [...s.importantProjects].sort((a, b) => a.order - b.order);
      const current = ordered.findIndex(item => item.id === projectId);
      const next = direction === 'up' ? current - 1 : current + 1;
      if (current < 0 || next < 0 || next >= ordered.length) return s;
      [ordered[current], ordered[next]] = [ordered[next], ordered[current]];
      return { ...s, importantProjects: ordered.map((item, order) => ({ ...item, order })) };
    }),
    addJournal: entry => update(s => ({ ...s, journal: [{ ...entry, id: id() }, ...s.journal] })),
    deleteJournal: entryId => update(s => ({ ...s, journal: s.journal.filter(entry => entry.id !== entryId) })),
    toggleBucket: bucketId => update(s => ({ ...s, bucket: s.bucket.map(item => item.id === bucketId ? { ...item, completed: !item.completed } : item) })),
    addBucket: title => update(s => ({ ...s, bucket: [...s.bucket, { id: id(), title, category: 'Experiences', completed: false }] })),
    deleteBucket: bucketId => update(s => ({ ...s, bucket: s.bucket.filter(item => item.id !== bucketId) })),
    saveHobby: hobbyId => update(s => ({ ...s, savedHobbies: s.savedHobbies.includes(hobbyId) ? s.savedHobbies.filter(item => item !== hobbyId) : [...s.savedHobbies, hobbyId] })),
    setDisplayName: displayName => update(s => ({ ...s, displayName })),
    setTheme: theme => update(s => ({ ...s, theme })),
    setCustomPalette: customPalette => update(s => ({ ...s, customPalette, theme: 'custom' })),
    completeOnboarding: chosenActivityIds => update(s => ({
      ...s,
      onboardingComplete: true,
      chosenActivityIds,
      savedHobbies: Array.from(new Set([...s.savedHobbies, ...chosenActivityIds.filter(item => item.startsWith('hobby:')).map(item => item.slice(6))])),
    })),
     updateActivityChoices: chosenActivityIds => update(s => ({ ...s, chosenActivityIds })),
     updateRecommendationAnswers: recommendationAnswers => update(s => ({ ...s, recommendationAnswers })),
     addGeneratedIdeas: (newHobbies, newActivities) => update(s => ({
       ...s,
       generatedHobbies: [...newHobbies.filter(item => ![...s.generatedHobbies, ...curatedHobbies].some(existing => existing.name.toLowerCase() === item.name.toLowerCase())), ...s.generatedHobbies],
       generatedActivities: [...newActivities.filter(item => ![...s.generatedActivities, ...curatedActivities].some(existing => existing.name.toLowerCase() === item.name.toLowerCase())), ...s.generatedActivities],
     })),
    addRoutine: (name, wakeTime) => {
      const routineId = id();
      update(s => ({ ...s, routines: [...s.routines, { id: routineId, name, wakeTime, reminder: false, steps: [] }] }));
      return routineId;
    },
    updateRoutine: (routineId, routine) => update(s => ({ ...s, routines: s.routines.map(item => item.id === routineId ? { ...item, ...routine } : item) })),
    deleteRoutine: routineId => update(s => ({ ...s, routines: s.routines.filter(item => item.id !== routineId) })),
    addRoutineStep: (routineId, title, minutes, time) => update(s => ({ ...s, routines: s.routines.map(routine => routine.id === routineId ? { ...routine, steps: [...routine.steps, { id: id(), title, minutes, time, completed: false }] } : routine) })),
    toggleRoutineStep: (routineId, stepId) => update(s => ({ ...s, routines: s.routines.map(routine => routine.id === routineId ? { ...routine, steps: routine.steps.map(step => step.id === stepId ? { ...step, completed: !step.completed } : step) } : routine) })),
    setFocusSettings: settings => update(s => ({ ...s, focusSettings: { ...s.focusSettings, ...settings } })),
    requestNotificationPermission, scheduleTaskReminder, cancelTaskReminder, scheduleRoutineReminder, cancelRoutineReminder,
    generateCrazyDay: () => {
      const chosen = state.chosenActivityIds.flatMap(reference => {
        if (reference.startsWith('activity:')) {
          const activity = [...state.generatedActivities, ...curatedActivities].find(item => item.id === reference.slice(9));
          return activity ? [activity] : [];
        }
        if (reference.startsWith('hobby:')) {
          const hobby = [...state.generatedHobbies, ...curatedHobbies].find(item => item.id === reference.slice(6));
          return hobby ? [{
            id: reference,
            name: `Try ${hobby.name}`,
            description: hobby.reason,
            category: hobby.category ?? 'Hobby',
            time: hobby.time,
            cost: hobby.cost,
            indoor: hobby.indoor,
            group: hobby.group,
            icon: hobby.icon,
            doodle: hobby.doodle,
            difficulty: hobby.difficulty,
            tags: hobby.tags,
          } satisfies Activity] : [];
        }
        return [];
      });
      return chosen.slice().sort(() => Math.random() - .5).slice(0, 3);
    },
  }), [state, loading]);
  return <ThemeContext.Provider value={{ theme: state.theme, customPalette: state.customPalette }}><Ctx.Provider value={value}>{children}</Ctx.Provider></ThemeContext.Provider>;
}
export const useDillyDo = () => { const value = useContext(Ctx); if (!value) throw new Error('useDillyDo must be used inside DillyDoProvider'); return value; };
export const useDillyDoTheme = () => useContext(ThemeContext);