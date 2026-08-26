import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, ReactNode, useContext, useEffect, useMemo, useState } from 'react';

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
export type Hobby = { id: string; name: string; reason: string; difficulty: string; time: string; cost: string; icon: string; tags: string[]; indoor: boolean; group: boolean };
export type Activity = { id: string; name: string; description: string; category: string; time: string; cost: string; indoor: boolean; group: boolean; icon: string };
type State = { tasks: Task[]; projects: Project[]; journal: JournalEntry[]; bucket: BucketItem[]; savedHobbies: string[]; displayName: string; theme: string; isPro: boolean };

const key = 'dilly-do-state-v1';
const today = new Date().toISOString().slice(0, 10);
const starter: State = {
  displayName: 'Gracie',
  theme: 'classic',
  isPro: false,
  tasks: [
    { id: 'welcome-1', title: 'Make today feel a little easier', date: today, time: '10:30', category: 'Personal', priority: 'medium', completed: false, notes: 'Start with one small thing.' },
    { id: 'welcome-2', title: 'Take a proper break', date: today, time: '15:00', category: 'Relaxation', priority: 'low', completed: false },
  ],
  projects: [{ id: 'project-1', title: 'Make space for a calmer week', description: 'A gentle reset for the things that are taking up headspace.', subtasks: [{ id: 'p1', title: 'Write down what is on my mind', completed: false }, { id: 'p2', title: 'Choose one next step', completed: false }] }],
  journal: [],
  bucket: [{ id: 'bucket-1', title: 'Have a picnic somewhere new', category: 'Experiences', completed: false }],
  savedHobbies: [],
};

const hobbies: Hobby[] = [
  { id: 'h1', name: 'Mini painting', reason: 'A creative, low-pressure way to make something with your hands.', difficulty: 'Easy', time: '20–45 min', cost: 'Under $10', icon: 'color-palette-outline', tags: ['creative', 'indoor', 'alone', 'short'], indoor: true, group: false },
  { id: 'h2', name: 'Air-dry clay', reason: 'Perfect for tactile making when you want a small win quickly.', difficulty: 'Easy', time: '30–60 min', cost: '$5–15', icon: 'shapes-outline', tags: ['creative', 'indoor', 'alone', 'making'], indoor: true, group: false },
  { id: 'h3', name: 'Photo walk', reason: 'A gentle reason to get outside and notice little details.', difficulty: 'Easy', time: '30 min', cost: 'Free', icon: 'camera-outline', tags: ['creative', 'outdoor', 'alone', 'short'], indoor: false, group: false },
  { id: 'h4', name: 'Bake something simple', reason: 'A cozy, practical project with a delicious finish.', difficulty: 'Easy', time: '45–75 min', cost: 'Under $10', icon: 'restaurant-outline', tags: ['creative', 'indoor', 'practical'], indoor: true, group: false },
  { id: 'h5', name: 'Origami', reason: 'A tiny, inexpensive craft with endless things to learn.', difficulty: 'Easy', time: '15–30 min', cost: 'Free', icon: 'paper-plane-outline', tags: ['creative', 'indoor', 'alone', 'short'], indoor: true, group: false },
  { id: 'h6', name: 'Bracelet making', reason: 'Make something wearable while your hands stay busy.', difficulty: 'Easy', time: '30–60 min', cost: '$5–15', icon: 'color-filter-outline', tags: ['creative', 'indoor', 'social', 'making'], indoor: true, group: true },
  { id: 'h7', name: 'Gardening', reason: 'A slower hobby that gives you something living to care for.', difficulty: 'Easy', time: '30–90 min', cost: '$5–20', icon: 'leaf-outline', tags: ['practical', 'outdoor', 'long-term'], indoor: false, group: false },
  { id: 'h8', name: 'Birdwatching', reason: 'A calming way to be outside and notice your surroundings.', difficulty: 'Easy', time: '30–60 min', cost: 'Free', icon: 'bird-outline', tags: ['nature', 'outdoor', 'alone', 'short'], indoor: false, group: false },
  { id: 'h9', name: 'Calligraphy', reason: 'A focused creative practice using very little space.', difficulty: 'Medium', time: '20–45 min', cost: 'Under $10', icon: 'create-outline', tags: ['creative', 'indoor', 'alone'], indoor: true, group: false },
  { id: 'h10', name: 'Collage', reason: 'Turn scraps and old magazines into something entirely yours.', difficulty: 'Easy', time: '30–60 min', cost: 'Free', icon: 'albums-outline', tags: ['creative', 'indoor', 'alone', 'making'], indoor: true, group: false },
  { id: 'h11', name: 'Dance practice', reason: 'A joyful movement hobby with no special equipment needed.', difficulty: 'Easy', time: '20–40 min', cost: 'Free', icon: 'musical-notes-outline', tags: ['movement', 'indoor', 'social'], indoor: true, group: true },
  { id: 'h12', name: 'Coding tiny tools', reason: 'Build useful little things and grow a skill over time.', difficulty: 'Medium', time: '45–90 min', cost: 'Free', icon: 'code-slash-outline', tags: ['technology', 'indoor', 'alone', 'long-term'], indoor: true, group: false },
];
const activities: Activity[] = [
  { id: 'a1', name: 'Make a cozy drink flight', description: 'Choose three flavors from what you already have and taste-test them.', category: 'Creative', time: '20 min', cost: 'Free', indoor: true, group: false, icon: 'cafe-outline' },
  { id: 'a2', name: 'Neighborhood photo walk', description: 'Pick a color and photograph five things that match it.', category: 'Outdoors', time: '30 min', cost: 'Free', indoor: false, group: false, icon: 'camera-outline' },
  { id: 'a3', name: 'Build a blanket reading nook', description: 'Make a soft corner, choose a short read, and put your phone away.', category: 'Relax', time: '45 min', cost: 'Free', indoor: true, group: false, icon: 'book-outline' },
  { id: 'a4', name: 'Friend recipe swap', description: 'Each person sends a favorite easy recipe and you try one together.', category: 'Friends', time: '60 min', cost: 'Under $10', indoor: true, group: true, icon: 'people-outline' },
  { id: 'a5', name: 'Tiny room reset', description: 'Set a 15-minute timer and clear only one visible surface.', category: 'Productive', time: '15 min', cost: 'Free', indoor: true, group: false, icon: 'sparkles-outline' },
  { id: 'a6', name: 'Draw with your non-dominant hand', description: 'Make three silly sketches without trying to make them perfect.', category: 'Creative', time: '20 min', cost: 'Free', indoor: true, group: false, icon: 'brush-outline' },
  { id: 'a7', name: 'Park picnic', description: 'Pack something simple, bring a blanket, and eat somewhere green.', category: 'Outdoors', time: '90 min', cost: 'Under $10', indoor: false, group: true, icon: 'sunny-outline' },
  { id: 'a8', name: 'Make a playlist for a fictional character', description: 'Choose ten songs and write one sentence about the character.', category: 'Creative', time: '30 min', cost: 'Free', indoor: true, group: false, icon: 'musical-notes-outline' },
  { id: 'a9', name: 'Stretch and reset', description: 'A gentle ten-minute movement break with slow breathing.', category: 'Movement', time: '10 min', cost: 'Free', indoor: true, group: false, icon: 'body-outline' },
];

type ContextValue = State & {
  loading: boolean;
  today: string;
  hobbies: Hobby[];
  activities: Activity[];
  addTask: (task: Omit<Task, 'id'>) => void;
  updateTask: (id: string, task: Partial<Omit<Task, 'id'>>) => void;
  toggleTask: (id: string) => void;
  deleteTask: (id: string) => void;
  duplicateTask: (id: string) => void;
  addProject: (title: string, description: string, subtasks?: string[]) => void;
  updateProject: (id: string, project: Partial<Omit<Project, 'id'>>) => void;
  deleteProject: (id: string) => void;
  addSubtask: (projectId: string, title: string) => void;
  toggleSubtask: (projectId: string, subtaskId: string) => void;
  addJournal: (entry: Omit<JournalEntry, 'id'>) => void;
  deleteJournal: (id: string) => void;
  toggleBucket: (id: string) => void;
  addBucket: (title: string) => void;
  saveHobby: (id: string) => void;
  setDisplayName: (name: string) => void;
  setTheme: (theme: string) => void;
  generateCrazyDay: () => void;
};
const Ctx = createContext<ContextValue | null>(null);
const id = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

export function DillyDoProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(starter);
  const [loading, setLoading] = useState(true);
  useEffect(() => { AsyncStorage.getItem(key).then(raw => { if (raw) setState(JSON.parse(raw) as State); }).finally(() => setLoading(false)); }, []);
  useEffect(() => { if (!loading) AsyncStorage.setItem(key, JSON.stringify(state)); }, [state, loading]);
  const update = (fn: (s: State) => State) => setState(s => fn(s));
  const value = useMemo<ContextValue>(() => ({
    ...state, loading, today, hobbies, activities,
    addTask: task => update(s => ({ ...s, tasks: [...s.tasks, { ...task, id: id(), createdAt: task.createdAt ?? new Date().toISOString() }] })),
    updateTask: (taskId, task) => update(s => ({ ...s, tasks: s.tasks.map(t => t.id === taskId ? { ...t, ...task } : t) })),
    toggleTask: taskId => update(s => ({ ...s, tasks: s.tasks.map(t => t.id === taskId ? { ...t, completed: !t.completed } : t) })),
    deleteTask: taskId => update(s => ({ ...s, tasks: s.tasks.filter(t => t.id !== taskId) })),
    duplicateTask: taskId => update(s => {
      const original = s.tasks.find(task => task.id === taskId);
      return original ? { ...s, tasks: [...s.tasks, { ...original, id: id(), title: `${original.title} (copy)`, completed: false, createdAt: new Date().toISOString() }] } : s;
    }),
    addProject: (title, description, subtasks = []) => update(s => ({ ...s, projects: [...s.projects, { id: id(), title, description, subtasks: subtasks.map(title => ({ id: id(), title, completed: false })), createdAt: new Date().toISOString() }] })),
    updateProject: (projectId, project) => update(s => ({ ...s, projects: s.projects.map(p => p.id === projectId ? { ...p, ...project } : p) })),
    deleteProject: projectId => update(s => ({ ...s, projects: s.projects.filter(p => p.id !== projectId) })),
    addSubtask: (projectId, title) => update(s => ({ ...s, projects: s.projects.map(p => p.id === projectId ? { ...p, subtasks: [...p.subtasks, { id: id(), title, completed: false }] } : p) })),
    toggleSubtask: (projectId, subtaskId) => update(s => ({ ...s, projects: s.projects.map(p => p.id === projectId ? { ...p, subtasks: p.subtasks.map(st => st.id === subtaskId ? { ...st, completed: !st.completed } : st) } : p) })),
    addJournal: entry => update(s => ({ ...s, journal: [{ ...entry, id: id() }, ...s.journal] })),
    deleteJournal: entryId => update(s => ({ ...s, journal: s.journal.filter(entry => entry.id !== entryId) })),
    toggleBucket: bucketId => update(s => ({ ...s, bucket: s.bucket.map(b => b.id === bucketId ? { ...b, completed: !b.completed } : b) })),
    addBucket: title => update(s => ({ ...s, bucket: [...s.bucket, { id: id(), title, category: 'Experiences', completed: false }] })),
    saveHobby: hobbyId => update(s => ({ ...s, savedHobbies: s.savedHobbies.includes(hobbyId) ? s.savedHobbies.filter(h => h !== hobbyId) : [...s.savedHobbies, hobbyId] })),
    setDisplayName: displayName => update(s => ({ ...s, displayName })),
    setTheme: theme => update(s => ({ ...s, theme })),
    generateCrazyDay: () => update(s => {
      const choices = activities.slice().sort(() => Math.random() - .5).slice(0, 3);
      const generated = choices.map((activity, index) => ({ id: id(), title: activity.name, date: today, time: index === 0 ? '11:00' : index === 1 ? '15:00' : '18:30', category: activity.category, priority: 'low' as const, completed: false, notes: activity.description }));
      return { ...s, tasks: [...s.tasks, ...generated] };
    }),
  }), [state, loading]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
export const useDillyDo = () => { const value = useContext(Ctx); if (!value) throw new Error('useDillyDo must be used inside DillyDoProvider'); return value; };