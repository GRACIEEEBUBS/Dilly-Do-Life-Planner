import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, ReactNode, useContext, useEffect, useMemo, useState } from 'react';

export type Task = { id: string; title: string; date: string; time?: string; category: string; priority: 'low' | 'medium' | 'high'; completed: boolean; notes?: string };
export type Project = { id: string; title: string; description: string; deadline?: string; subtasks: { id: string; title: string; completed: boolean }[] };
export type JournalEntry = { id: string; title: string; body: string; mood: string; date: string };
export type BucketItem = { id: string; title: string; category: string; completed: boolean };
export type Hobby = { id: string; name: string; reason: string; difficulty: string; time: string; cost: string; icon: string };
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
  { id: 'h1', name: 'Mini painting', reason: 'A creative, low-pressure way to make something with your hands.', difficulty: 'Easy', time: '20–45 min', cost: 'Under $10', icon: 'color-palette-outline' },
  { id: 'h2', name: 'Air-dry clay', reason: 'Perfect for tactile making when you want a small win quickly.', difficulty: 'Easy', time: '30–60 min', cost: '$5–15', icon: 'shapes-outline' },
  { id: 'h3', name: 'Photo walk', reason: 'A gentle reason to get outside and notice little details.', difficulty: 'Easy', time: '30 min', cost: 'Free', icon: 'camera-outline' },
  { id: 'h4', name: 'Bake something simple', reason: 'A cozy, practical project with a delicious finish.', difficulty: 'Easy', time: '45–75 min', cost: 'Under $10', icon: 'restaurant-outline' },
];

type ContextValue = State & { loading: boolean; today: string; hobbies: Hobby[]; addTask: (task: Omit<Task, 'id'>) => void; toggleTask: (id: string) => void; deleteTask: (id: string) => void; addProject: (title: string, description: string) => void; toggleSubtask: (projectId: string, subtaskId: string) => void; addJournal: (entry: Omit<JournalEntry, 'id'>) => void; toggleBucket: (id: string) => void; addBucket: (title: string) => void; saveHobby: (id: string) => void; setDisplayName: (name: string) => void; setTheme: (theme: string) => void; };
const Ctx = createContext<ContextValue | null>(null);
const id = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

export function DillyDoProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(starter);
  const [loading, setLoading] = useState(true);
  useEffect(() => { AsyncStorage.getItem(key).then(raw => { if (raw) setState(JSON.parse(raw) as State); }).finally(() => setLoading(false)); }, []);
  useEffect(() => { if (!loading) AsyncStorage.setItem(key, JSON.stringify(state)); }, [state, loading]);
  const update = (fn: (s: State) => State) => setState(s => fn(s));
  const value = useMemo<ContextValue>(() => ({
    ...state, loading, today, hobbies,
    addTask: task => update(s => ({ ...s, tasks: [...s.tasks, { ...task, id: id() }] })),
    toggleTask: taskId => update(s => ({ ...s, tasks: s.tasks.map(t => t.id === taskId ? { ...t, completed: !t.completed } : t) })),
    deleteTask: taskId => update(s => ({ ...s, tasks: s.tasks.filter(t => t.id !== taskId) })),
    addProject: (title, description) => update(s => ({ ...s, projects: [...s.projects, { id: id(), title, description, subtasks: [] }] })),
    toggleSubtask: (projectId, subtaskId) => update(s => ({ ...s, projects: s.projects.map(p => p.id === projectId ? { ...p, subtasks: p.subtasks.map(st => st.id === subtaskId ? { ...st, completed: !st.completed } : st) } : p) })),
    addJournal: entry => update(s => ({ ...s, journal: [{ ...entry, id: id() }, ...s.journal] })),
    toggleBucket: bucketId => update(s => ({ ...s, bucket: s.bucket.map(b => b.id === bucketId ? { ...b, completed: !b.completed } : b) })),
    addBucket: title => update(s => ({ ...s, bucket: [...s.bucket, { id: id(), title, category: 'Experiences', completed: false }] })),
    saveHobby: hobbyId => update(s => ({ ...s, savedHobbies: s.savedHobbies.includes(hobbyId) ? s.savedHobbies.filter(h => h !== hobbyId) : [...s.savedHobbies, hobbyId] })),
    setDisplayName: displayName => update(s => ({ ...s, displayName })),
    setTheme: theme => update(s => ({ ...s, theme })),
  }), [state, loading]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
export const useDillyDo = () => { const value = useContext(Ctx); if (!value) throw new Error('useDillyDo must be used inside DillyDoProvider'); return value; };