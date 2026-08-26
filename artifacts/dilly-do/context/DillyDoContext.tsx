import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import React, { createContext, ReactNode, useContext, useEffect, useMemo, useState } from 'react';
import { ImageSourcePropType, Platform } from 'react-native';
import { additionalActivitySeeds, additionalHobbySeeds, catalogInstructions, catalogMaterials } from '../data/activityCatalog';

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
export type JournalEntry = { id: string; title: string; body: string; mood: string; date: string; tags?: string[] };
export type BucketItem = { id: string; title: string; category: string; completed: boolean; deadline?: string; notes?: string };
export type Hobby = {
  id: string; name: string; reason: string; difficulty: string; time: string; cost: string; icon: string; tags: string[]; indoor: boolean; group: boolean; category?: string;
  image?: ImageSourcePropType; materials?: string[]; instructions?: string[]; details?: string; beginnerFriendly?: boolean; relatedIds?: string[];
};
export type Activity = {
  id: string; name: string; description: string; category: string; time: string; cost: string; indoor: boolean; group: boolean; icon: string;
  image?: ImageSourcePropType; materials?: string[]; instructions?: string[]; details?: string; difficulty?: string; beginnerFriendly?: boolean; tags?: string[]; relatedIds?: string[];
};
export type RoutineStep = { id: string; title: string; minutes: number; completed: boolean };
export type Routine = { id: string; name: string; wakeTime: string; reminder: boolean; notificationId?: string; steps: RoutineStep[] };
export type FocusSettings = { enabled: boolean; minutes: number; message: string };
type State = {
  tasks: Task[]; projects: Project[]; journal: JournalEntry[]; bucket: BucketItem[]; savedHobbies: string[];
  displayName: string; theme: string; routines: Routine[]; focusSettings: FocusSettings;
};
const ThemeContext = createContext<string>('classic');

const key = 'dilly-do-state-v2';
const legacyKey = 'dilly-do-state-v1';
const today = new Date().toISOString().slice(0, 10);
const pizzaImage = require('../assets/images/pizza-making.jpeg');
const curatedImages = {
  painting: require('../assets/images/catalog/creative-painting.jpg'),
  clay: require('../assets/images/catalog/creative-paper.jpg'),
  photo: require('../assets/images/catalog/nature-outdoor.jpg'),
  baking: require('../assets/images/catalog/food-baking.jpg'),
  paper: require('../assets/images/catalog/creative-paper.jpg'),
  jewelry: require('../assets/images/catalog/creative-jewelry.jpg'),
  garden: require('../assets/images/catalog/nature-garden.jpg'),
  nature: require('../assets/images/catalog/nature-bird.jpg'),
  calligraphy: require('../assets/images/catalog/creative-paper.jpg'),
  collage: require('../assets/images/catalog/creative-paper.jpg'),
  dance: require('../assets/images/catalog/movement-yoga.jpg'),
  drink: require('../assets/images/catalog/food-drink.jpg'),
  reading: require('../assets/images/catalog/relax-reading.jpg'),
  friends: require('../assets/images/catalog/social-table.jpg'),
  reset: require('../assets/images/catalog/relax-still.jpg'),
  picnic: require('../assets/images/catalog/nature-outdoor.jpg'),
  music: require('../assets/images/catalog/music-instrument.jpg'),
  movement: require('../assets/images/catalog/movement-sport.jpg'),
} satisfies Record<string, ImageSourcePropType>;

const includesOne = (value: string, terms: string[]) => terms.some(term => value.includes(term));

function catalogImage(category: string, name = ''): ImageSourcePropType {
  const label = `${category} ${name}`.toLowerCase();
  if (includesOne(label, ['pizza'])) return pizzaImage;
  if (includesOne(label, ['jewelry', 'bead', 'bracelet', 'wire wrapping'])) return curatedImages.jewelry;
  if (includesOne(label, ['embroidery', 'mending', 'sewing', 'crochet', 'knitting', 'macramé', 'textile'])) return require('../assets/images/catalog/creative-textile.jpg');
  if (includesOne(label, ['origami', 'paper', 'zine', 'bookbinding', 'card', 'collage', 'stamp', 'calligraphy', 'lettering', 'marbling', 'cyanotype'])) return curatedImages.paper;
  if (includesOne(label, ['painting', 'drawing', 'sketch', 'illustration', 'watercolor', 'gouache', 'printmaking', 'clay', 'pottery', 'color palette'])) return curatedImages.painting;
  if (includesOne(label, ['guitar', 'piano', 'ukulele', 'violin', 'singing', 'drumming', 'harmonica', 'melody', 'chord'])) return curatedImages.music;
  if (includesOne(label, ['music', 'song', 'dj', 'beat', 'playlist', 'production', 'mix'])) return require('../assets/images/catalog/music-studio.jpg');
  if (includesOne(label, ['bird', 'binocular'])) return curatedImages.nature;
  if (includesOne(label, ['garden', 'herb', 'succulent', 'plant', 'grow', 'mushroom'])) return curatedImages.garden;
  if (includesOne(label, ['kayak', 'paddle', 'water'])) return require('../assets/images/catalog/nature-water.jpg');
  if (includesOne(label, ['hike', 'walk', 'cycle', 'beach', 'cloud', 'rock', 'leaf', 'geocach', 'nature', 'outdoor', 'photo'])) return curatedImages.photo;
  if (includesOne(label, ['bread', 'bake', 'cookie', 'cake', 'sourdough', 'dough', 'granola'])) return curatedImages.baking;
  if (includesOne(label, ['tea', 'smoothie', 'drink', 'iced'])) return curatedImages.drink;
  if (includesOne(label, ['pasta', 'cook', 'recipe', 'pickle', 'ferment', 'spice', 'salad', 'snack', 'food'])) return require('../assets/images/catalog/food-cooking.jpg');
  if (includesOne(label, ['astronomy', 'stargaz', 'constellation'])) return require('../assets/images/catalog/learning-astronomy.jpg');
  if (includesOne(label, ['learn', 'coding', 'history', 'archaeology', 'language', 'writing', 'chess', 'geography', 'psychology', 'science', 'architecture', 'philosophy', 'finance', 'museum', 'map'])) return require('../assets/images/catalog/learning-desk.jpg');
  if (includesOne(label, ['yoga', 'pilates', 'dance', 'stretch', 'meditation', 'breathwork'])) return require('../assets/images/catalog/movement-yoga.jpg');
  if (includesOne(label, ['badminton', 'tennis', 'swimming', 'skate', 'roller', 'climb', 'martial', 'running', 'table tennis', 'volleyball', 'active', 'movement'])) return curatedImages.movement;
  if (includesOne(label, ['read', 'album', 'book'])) return curatedImages.reading;
  if (includesOne(label, ['relax', 'puzzle', 'coloring', 'pressing flowers', 'reset'])) return curatedImages.reset;
  if (includesOne(label, ['social', 'friend', 'board game', 'club', 'volunteer', 'debate', 'theater', 'improv', 'craft night'])) return curatedImages.friends;
  return curatedImages.garden;
}

export function getCategoryImage(category: string): ImageSourcePropType {
  return catalogImage(category);
}

if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
  });
}

const starter: State = {
  displayName: 'Gracie',
  theme: 'auto',
  tasks: [
    { id: 'welcome-1', title: 'Make today feel a little easier', date: today, time: '10:30', category: 'Personal', priority: 'medium', completed: false, notes: 'Start with one small thing.' },
    { id: 'welcome-2', title: 'Take a proper break', date: today, time: '15:00', category: 'Relaxation', priority: 'low', completed: false },
  ],
  projects: [{ id: 'project-1', title: 'Make space for a calmer week', description: 'A gentle reset for the things that are taking up headspace.', subtasks: [{ id: 'p1', title: 'Write down what is on my mind', completed: false }, { id: 'p2', title: 'Choose one next step', completed: false }] }],
  journal: [],
  bucket: [{ id: 'bucket-1', title: 'Have a picnic somewhere new', category: 'Experiences', completed: false }],
  savedHobbies: [],
  routines: [{ id: 'routine-1', name: 'A softer start', wakeTime: '07:30', reminder: false, steps: [{ id: 'routine-step-1', title: 'Drink water and open the curtains', minutes: 3, completed: false }, { id: 'routine-step-2', title: 'Stretch or breathe slowly', minutes: 5, completed: false }, { id: 'routine-step-3', title: 'Choose one kind intention', minutes: 2, completed: false }] }],
  focusSettings: { enabled: false, minutes: 25, message: 'A little quiet space for what matters.' },
};

const starterHobbies: Hobby[] = [
  { id: 'pizza-making', name: 'Pizza making', reason: 'Turn a quiet afternoon into a warm, hands-on project with a delicious finish.', difficulty: 'Medium', time: '90 min', cost: '$5–15', icon: 'restaurant-outline', tags: ['creative', 'indoor', 'making', 'practical', 'long-term'], indoor: true, group: true, image: pizzaImage, materials: ['Pizza dough or flour and yeast', 'Tomato sauce', 'Cheese', 'Your favorite toppings', 'Baking tray or pizza stone'], instructions: ['Set the oven as hot as it safely goes and prepare your tray.', 'Stretch the dough gently into a round; it does not need to be perfect.', 'Spread a thin layer of sauce, then add cheese and a few toppings.', 'Bake until the crust is golden and the cheese is bubbling.', 'Let it cool briefly, slice, and write down one topping idea for next time.'] },
  { id: 'h1', name: 'Mini painting', reason: 'A creative, low-pressure way to make something with your hands.', difficulty: 'Easy', time: '20–45 min', cost: 'Under $10', icon: 'color-palette-outline', tags: ['creative', 'indoor', 'alone', 'short'], indoor: true, group: false, image: curatedImages.painting },
  { id: 'h2', name: 'Air-dry clay', reason: 'Perfect for tactile making when you want a small win quickly.', difficulty: 'Easy', time: '30–60 min', cost: '$5–15', icon: 'shapes-outline', tags: ['creative', 'indoor', 'alone', 'making'], indoor: true, group: false, image: curatedImages.clay },
  { id: 'h3', name: 'Photo walk', reason: 'A gentle reason to get outside and notice little details.', difficulty: 'Easy', time: '30 min', cost: 'Free', icon: 'camera-outline', tags: ['creative', 'outdoor', 'alone', 'short'], indoor: false, group: false, image: curatedImages.photo },
  { id: 'h4', name: 'Bake something simple', reason: 'A cozy, practical project with a delicious finish.', difficulty: 'Easy', time: '45–75 min', cost: 'Under $10', icon: 'restaurant-outline', tags: ['creative', 'indoor', 'practical'], indoor: true, group: false, image: curatedImages.baking },
  { id: 'h5', name: 'Origami', reason: 'A tiny, inexpensive craft with endless things to learn.', difficulty: 'Easy', time: '15–30 min', cost: 'Free', icon: 'paper-plane-outline', tags: ['creative', 'indoor', 'alone', 'short'], indoor: true, group: false, image: curatedImages.paper },
  { id: 'h6', name: 'Bracelet making', reason: 'Make something wearable while your hands stay busy.', difficulty: 'Easy', time: '30–60 min', cost: '$5–15', icon: 'color-filter-outline', tags: ['creative', 'indoor', 'social', 'making'], indoor: true, group: true, image: curatedImages.jewelry },
  { id: 'h7', name: 'Gardening', reason: 'A slower hobby that gives you something living to care for.', difficulty: 'Easy', time: '30–90 min', cost: '$5–20', icon: 'leaf-outline', tags: ['practical', 'outdoor', 'long-term'], indoor: false, group: false, image: curatedImages.garden },
  { id: 'h8', name: 'Birdwatching', reason: 'A calming way to be outside and notice your surroundings.', difficulty: 'Easy', time: '30–60 min', cost: 'Free', icon: 'eye-outline', tags: ['nature', 'outdoor', 'alone', 'short'], indoor: false, group: false, image: curatedImages.nature },
  { id: 'h9', name: 'Calligraphy', reason: 'A focused creative practice using very little space.', difficulty: 'Medium', time: '20–45 min', cost: 'Under $10', icon: 'create-outline', tags: ['creative', 'indoor', 'alone'], indoor: true, group: false, image: curatedImages.calligraphy },
  { id: 'h10', name: 'Collage', reason: 'Turn scraps and old magazines into something entirely yours.', difficulty: 'Easy', time: '30–60 min', cost: 'Free', icon: 'albums-outline', tags: ['creative', 'indoor', 'alone', 'making'], indoor: true, group: false, image: curatedImages.collage },
  { id: 'h11', name: 'Dance practice', reason: 'A joyful movement hobby with no special equipment needed.', difficulty: 'Easy', time: '20–40 min', cost: 'Free', icon: 'musical-notes-outline', tags: ['movement', 'indoor', 'social'], indoor: true, group: true, image: curatedImages.dance },
];
const starterActivities: Activity[] = [
  { id: 'pizza-night', name: 'Make pizza from scratch', description: 'A cozy, hands-on kitchen project that ends in a meal you can share.', category: 'Cooking', time: '90 min', cost: '$5–15', indoor: true, group: true, icon: 'restaurant-outline', image: pizzaImage, materials: ['Dough', 'Sauce', 'Cheese', 'Toppings'], instructions: ['Prepare the dough and toppings.', 'Build a simple pizza.', 'Bake until golden and bubbling.', 'Enjoy it while it is warm.'] },
  { id: 'a1', name: 'Make a cozy drink flight', description: 'Choose three flavors from what you already have and taste-test them.', category: 'Creative', time: '20 min', cost: 'Free', indoor: true, group: false, icon: 'cafe-outline', image: curatedImages.drink },
  { id: 'a2', name: 'Neighborhood photo walk', description: 'Pick a color and photograph five things that match it.', category: 'Outdoors', time: '30 min', cost: 'Free', indoor: false, group: false, icon: 'camera-outline', image: curatedImages.photo },
  { id: 'a3', name: 'Build a blanket reading nook', description: 'Make a soft corner, choose a short read, and put your phone away.', category: 'Relax', time: '45 min', cost: 'Free', indoor: true, group: false, icon: 'book-outline', image: curatedImages.reading },
  { id: 'a4', name: 'Friend recipe swap', description: 'Each person sends a favorite easy recipe and you try one together.', category: 'Friends', time: '60 min', cost: 'Under $10', indoor: true, group: true, icon: 'people-outline', image: curatedImages.friends },
  { id: 'a5', name: 'Tiny room reset', description: 'Set a 15-minute timer and clear only one visible surface.', category: 'Productive', time: '15 min', cost: 'Free', indoor: true, group: false, icon: 'sparkles-outline', image: curatedImages.reset },
  { id: 'a6', name: 'Draw with your non-dominant hand', description: 'Make three silly sketches without trying to make them perfect.', category: 'Creative', time: '20 min', cost: 'Free', indoor: true, group: false, icon: 'brush-outline', image: curatedImages.painting },
  { id: 'a7', name: 'Park picnic', description: 'Pack something simple, bring a blanket, and eat somewhere green.', category: 'Outdoors', time: '90 min', cost: 'Under $10', indoor: false, group: true, icon: 'sunny-outline', image: curatedImages.picnic },
  { id: 'a8', name: 'Make a playlist for a fictional character', description: 'Choose ten songs and write one sentence about the character.', category: 'Creative', time: '30 min', cost: 'Free', indoor: true, group: false, icon: 'musical-notes-outline', image: curatedImages.music },
  { id: 'a9', name: 'Stretch and reset', description: 'A gentle ten-minute movement break with slow breathing.', category: 'Movement', time: '10 min', cost: 'Free', indoor: true, group: false, icon: 'body-outline', image: curatedImages.movement },
];

const hobbies: Hobby[] = [
  ...starterHobbies,
  ...additionalHobbySeeds.map(seed => ({
    ...seed,
    reason: `${seed.name} is a low-pressure ${seed.category.toLowerCase()} hobby you can begin with a simple first session and return to whenever you want a change of pace.`,
    image: catalogImage(seed.category, seed.name),
    materials: catalogMaterials(seed.category),
    instructions: catalogInstructions(seed.name, seed.category),
    details: `A beginner-friendly way to explore ${seed.name.toLowerCase()} without needing a perfect setup.`,
    beginnerFriendly: seed.difficulty === 'Beginner',
  })),
];

const activities: Activity[] = [
  ...starterActivities,
  ...additionalActivitySeeds.map(seed => ({
    ...seed,
    description: `Try ${seed.name.toLowerCase()} as a small ${seed.category.toLowerCase()} reset with an easy first step.`,
    image: catalogImage(seed.category, seed.name),
    materials: catalogMaterials(seed.category),
    instructions: catalogInstructions(seed.name, seed.category),
    details: `This is a practical, beginner-friendly invitation to explore ${seed.name.toLowerCase()} and notice what you enjoy.`,
    beginnerFriendly: seed.difficulty === 'Beginner',
  })),
];

type ContextValue = State & {
  loading: boolean; today: string; hobbies: Hobby[]; activities: Activity[]; notificationSupported: boolean;
  addTask: (task: Omit<Task, 'id'>) => string; updateTask: (id: string, task: Partial<Omit<Task, 'id'>>) => void; toggleTask: (id: string) => void; deleteTask: (id: string) => void; duplicateTask: (id: string) => void;
  addProject: (title: string, description: string, subtasks?: string[]) => void; updateProject: (id: string, project: Partial<Omit<Project, 'id'>>) => void; deleteProject: (id: string) => void; addSubtask: (projectId: string, title: string) => void; toggleSubtask: (projectId: string, subtaskId: string) => void;
  addJournal: (entry: Omit<JournalEntry, 'id'>) => void; deleteJournal: (id: string) => void; toggleBucket: (id: string) => void; addBucket: (title: string) => void; saveHobby: (id: string) => void; setDisplayName: (name: string) => void; setTheme: (theme: string) => void;
  addRoutine: (name: string, wakeTime: string) => void; updateRoutine: (id: string, routine: Partial<Omit<Routine, 'id'>>) => void; deleteRoutine: (id: string) => void; addRoutineStep: (routineId: string, title: string, minutes: number) => void; toggleRoutineStep: (routineId: string, stepId: string) => void; setFocusSettings: (settings: Partial<FocusSettings>) => void;
  requestNotificationPermission: () => Promise<boolean>; scheduleTaskReminder: (task: Task) => Promise<boolean>; cancelTaskReminder: (task: Task) => Promise<void>; scheduleRoutineReminder: (routine: Routine) => Promise<boolean>; cancelRoutineReminder: (routine: Routine) => Promise<void>;
  generateCrazyDay: () => void;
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
    Promise.all([AsyncStorage.getItem(key), AsyncStorage.getItem(legacyKey)]).then(([current, legacy]) => {
      const raw = current ?? legacy;
      if (raw) {
        const saved = JSON.parse(raw) as Partial<State>;
        setState({ ...starter, ...saved, tasks: saved.tasks ?? starter.tasks, projects: saved.projects ?? starter.projects, journal: saved.journal ?? [], bucket: saved.bucket ?? [], savedHobbies: saved.savedHobbies ?? [], routines: saved.routines ?? starter.routines, focusSettings: saved.focusSettings ?? starter.focusSettings });
      }
    }).finally(() => setLoading(false));
  }, []);
  useEffect(() => { if (!loading) AsyncStorage.setItem(key, JSON.stringify(state)); }, [state, loading]);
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
    const notificationId = await Notifications.scheduleNotificationAsync({ content: { title: 'Dilly Do reminder', body: task.title, data: { taskId: task.id }, sound: 'default' }, trigger });
    update(s => ({ ...s, tasks: s.tasks.map(item => item.id === task.id ? { ...item, notificationId } : item) }));
    return true;
  };
  const cancelRoutineReminder = async (routine: Routine) => {
    if (Platform.OS !== 'web' && routine.notificationId) await Notifications.cancelScheduledNotificationAsync(routine.notificationId);
    if (routine.notificationId) update(s => ({ ...s, routines: s.routines.map(item => item.id === routine.id ? { ...item, notificationId: undefined } : item) }));
  };
  const scheduleRoutineReminder = async (routine: Routine) => {
    if (!(await requestNotificationPermission()) || !/^\d{1,2}:\d{2}$/.test(routine.wakeTime)) return false;
    const [hour, minute] = routine.wakeTime.split(':').map(Number);
    if (routine.notificationId) await Notifications.cancelScheduledNotificationAsync(routine.notificationId);
    const notificationId = await Notifications.scheduleNotificationAsync({ content: { title: routine.name, body: 'Your gentle morning routine is ready.', data: { routineId: routine.id }, sound: 'default' }, trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour, minute } });
    update(s => ({ ...s, routines: s.routines.map(item => item.id === routine.id ? { ...item, notificationId } : item) }));
    return true;
  };

  const value = useMemo<ContextValue>(() => ({
    ...state, loading, today, hobbies, activities, notificationSupported: Platform.OS !== 'web',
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
    addJournal: entry => update(s => ({ ...s, journal: [{ ...entry, id: id() }, ...s.journal] })),
    deleteJournal: entryId => update(s => ({ ...s, journal: s.journal.filter(entry => entry.id !== entryId) })),
    toggleBucket: bucketId => update(s => ({ ...s, bucket: s.bucket.map(item => item.id === bucketId ? { ...item, completed: !item.completed } : item) })),
    addBucket: title => update(s => ({ ...s, bucket: [...s.bucket, { id: id(), title, category: 'Experiences', completed: false }] })),
    saveHobby: hobbyId => update(s => ({ ...s, savedHobbies: s.savedHobbies.includes(hobbyId) ? s.savedHobbies.filter(item => item !== hobbyId) : [...s.savedHobbies, hobbyId] })),
    setDisplayName: displayName => update(s => ({ ...s, displayName })),
    setTheme: theme => update(s => ({ ...s, theme })),
    addRoutine: (name, wakeTime) => update(s => ({ ...s, routines: [...s.routines, { id: id(), name, wakeTime, reminder: false, steps: [] }] })),
    updateRoutine: (routineId, routine) => update(s => ({ ...s, routines: s.routines.map(item => item.id === routineId ? { ...item, ...routine } : item) })),
    deleteRoutine: routineId => update(s => ({ ...s, routines: s.routines.filter(item => item.id !== routineId) })),
    addRoutineStep: (routineId, title, minutes) => update(s => ({ ...s, routines: s.routines.map(routine => routine.id === routineId ? { ...routine, steps: [...routine.steps, { id: id(), title, minutes, completed: false }] } : routine) })),
    toggleRoutineStep: (routineId, stepId) => update(s => ({ ...s, routines: s.routines.map(routine => routine.id === routineId ? { ...routine, steps: routine.steps.map(step => step.id === stepId ? { ...step, completed: !step.completed } : step) } : routine) })),
    setFocusSettings: settings => update(s => ({ ...s, focusSettings: { ...s.focusSettings, ...settings } })),
    requestNotificationPermission, scheduleTaskReminder, cancelTaskReminder, scheduleRoutineReminder, cancelRoutineReminder,
    generateCrazyDay: () => update(s => {
      const choices = activities.slice().sort(() => Math.random() - .5).slice(0, 3);
      const generated = choices.map((activity, index) => ({ id: id(), title: activity.name, date: today, time: index === 0 ? '11:00' : index === 1 ? '15:00' : '18:30', category: activity.category, priority: 'low' as const, completed: false, notes: activity.description, image: activity.image }));
      return { ...s, tasks: [...s.tasks, ...generated] };
    }),
  }), [state, loading]);
  return <ThemeContext.Provider value={state.theme}><Ctx.Provider value={value}>{children}</Ctx.Provider></ThemeContext.Provider>;
}
export const useDillyDo = () => { const value = useContext(Ctx); if (!value) throw new Error('useDillyDo must be used inside DillyDoProvider'); return value; };
export const useDillyDoTheme = () => useContext(ThemeContext);