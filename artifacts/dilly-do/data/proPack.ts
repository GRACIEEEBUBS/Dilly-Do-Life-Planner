import { seasonalPalettes, maturePalettes, proPalettes } from '@/constants/colors';

export type Pack = 'free' | 'pro';

export type ThemeCollection = {
  id: string;
  name: string;
  collection: string;
  pack: Pack;
  description: string;
  palette: { background: string; primary: string; secondary: string };
};

export type ProFeature = {
  id: string;
  title: string;
  description: string;
  icon: string;
};

export const freeThemes: ThemeCollection[] = [
  { id: 'spring', name: 'Spring', collection: 'Seasonal', pack: 'free', description: 'Light, hopeful, and growing.', palette: seasonalPalettes.spring },
  { id: 'easter', name: 'Easter', collection: 'Seasonal', pack: 'free', description: 'A soft little celebration.', palette: seasonalPalettes.easter },
  { id: 'summer', name: 'Summer', collection: 'Seasonal', pack: 'free', description: 'Fresh air and open windows.', palette: seasonalPalettes.summer },
  { id: 'fall', name: 'Autumn', collection: 'Seasonal', pack: 'free', description: 'Warm, grounded, and golden.', palette: seasonalPalettes.fall },
  { id: 'winter', name: 'Winter', collection: 'Seasonal', pack: 'free', description: 'Quiet skies and clear mornings.', palette: seasonalPalettes.winter },
  { id: 'christmas', name: 'Christmas', collection: 'Seasonal', pack: 'free', description: 'A gentle festive glow.', palette: seasonalPalettes.christmas },
  { id: 'classic', name: 'Classic', collection: 'Everyday', pack: 'free', description: 'The original Dilly Do palette.', palette: seasonalPalettes.spring },
  { id: 'auto', name: 'Auto season', collection: 'Everyday', pack: 'free', description: 'Follow the atmosphere outside.', palette: seasonalPalettes.spring },
  { id: 'ink', name: 'Ink & Stone', collection: 'Mature', pack: 'free', description: 'A calm, focused desk in blue-grey.', palette: maturePalettes.ink },
  { id: 'olive', name: 'Soft Olive', collection: 'Mature', pack: 'free', description: 'A grounded garden notebook.', palette: maturePalettes.olive },
  { id: 'terracotta', name: 'Quiet Terracotta', collection: 'Mature', pack: 'free', description: 'Warm clay, linen, and slow afternoons.', palette: maturePalettes.terracotta },
  { id: 'coastal', name: 'Calm Coastal', collection: 'Mature', pack: 'free', description: 'A clear horizon and a little breathing room.', palette: maturePalettes.coastal },
  { id: 'plum', name: 'Dusty Plum', collection: 'Mature', pack: 'free', description: 'Soft studio light with a creative edge.', palette: maturePalettes.plum },
];

const proPalette = (id: string, name: string, collection: string, description: string, palette: { background: string; primary: string; secondary: string }): ThemeCollection => ({
  id, name, collection, pack: 'pro', description, palette,
});

export const proThemes: ThemeCollection[] = [
  proPalette('pro-cottage', 'Cottage', 'Aesthetic', 'A tiny cottage table covered in plans.', proPalettes['pro-cottage']),
  proPalette('pro-bookstore', 'Bookstore', 'Aesthetic', 'Paper, ink, and a quiet corner.', proPalettes['pro-bookstore']),
  proPalette('pro-cafe', 'Café', 'Aesthetic', 'A warm cup and a fresh page.', proPalettes['pro-cafe']),
  proPalette('pro-rainy', 'Rainy Day', 'Special', 'A cosy window seat for slower plans.', proPalettes['pro-rainy']),
  proPalette('pro-weekend', 'Weekend', 'Special', 'Bright enough for plans, soft enough for rest.', proPalettes['pro-weekend']),
];

export const proFeatures: ProFeature[] = [
  { id: 'planner', title: 'Advanced planner', description: 'Weekly and monthly planning, recurring activities, reusable schedules, and richer routines.', icon: 'calendar-outline' },
  { id: 'finder', title: 'Activity Finder+', description: 'Mix time, mood, location, energy, and interests for more specific suggestions.', icon: 'sparkles-outline' },
  { id: 'memories', title: 'Memories collections', description: 'Unlimited memories with collections, favorites, timeline view, and On This Day.', icon: 'images-outline' },
  { id: 'projects', title: 'Project depth', description: 'Unlimited Important Projects, long-term milestones, progress history, and richer notes.', icon: 'briefcase-outline' },
  { id: 'goals', title: 'Goals & insights', description: 'Unlimited goals, milestone tracking, progress insights, and gentle achievement markers.', icon: 'trophy-outline' },
  { id: 'routines', title: 'Routine library', description: 'Save reusable routine templates and create more detailed morning and focus flows.', icon: 'sunny-outline' },
  { id: 'collections', title: 'Exclusive collections', description: 'Unlock the full lookbook of seasonal, aesthetic, and special-day ideas.', icon: 'albums-outline' },
];

export const packLabel = (pack: Pack) => pack === 'pro' ? 'PRO ✨' : 'FREE';