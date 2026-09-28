import { seasonalPalettes, maturePalettes, proPalettes } from '@/constants/colors';

export type Pack = 'free' | 'pro';

export type ThemeCollection = {
  id: string;
  name: string;
  collection: string;
  pack: Pack;
  description: string;
  palette: { background: string; primary: string; secondary: string };
  pattern?: { left: 'solid' | 'stripes' | 'dots'; right: 'solid' | 'stripes' | 'dots' };
};

export type ProFeature = {
  id: string;
  title: string;
  description: string;
  icon: string;
};

export const freeThemes: ThemeCollection[] = [
  { id: 'spring', name: 'Spring', collection: 'Seasonal', pack: 'free', description: 'Pink with sage stripes.', palette: seasonalPalettes.spring, pattern: { left: 'solid', right: 'stripes' } },
  { id: 'summer', name: 'Summer', collection: 'Seasonal', pack: 'free', description: 'Turquoise with butter-yellow dots.', palette: seasonalPalettes.summer, pattern: { left: 'solid', right: 'dots' } },
  { id: 'fall', name: 'Autumn', collection: 'Seasonal', pack: 'free', description: 'Burgundy stripes and warm cream.', palette: seasonalPalettes.fall, pattern: { left: 'stripes', right: 'solid' } },
  { id: 'winter', name: 'Winter', collection: 'Seasonal', pack: 'free', description: 'Lavender with icy blue stripes.', palette: seasonalPalettes.winter, pattern: { left: 'solid', right: 'stripes' } },
  { id: 'christmas', name: 'Christmas', collection: 'Seasonal', pack: 'free', description: 'A gentle festive glow.', palette: seasonalPalettes.christmas },
  { id: 'easter', name: 'Easter', collection: 'Seasonal', pack: 'free', description: 'A soft little celebration.', palette: seasonalPalettes.easter, pattern: { left: 'dots', right: 'solid' } },
  { id: 'ink', name: 'Ink & Stone', collection: 'Mature', pack: 'free', description: 'A calm, focused desk in blue-grey.', palette: maturePalettes.ink },
  { id: 'olive', name: 'Soft Olive', collection: 'Mature', pack: 'free', description: 'A grounded garden notebook.', palette: maturePalettes.olive, pattern: { left: 'stripes', right: 'solid' } },
  { id: 'coastal', name: 'Calm Coastal', collection: 'Mature', pack: 'free', description: 'A clear horizon and a little breathing room.', palette: maturePalettes.coastal, pattern: { left: 'solid', right: 'dots' } },
  { id: 'plum', name: 'Dusty Plum', collection: 'Mature', pack: 'free', description: 'Soft studio light with a creative edge.', palette: maturePalettes.plum, pattern: { left: 'dots', right: 'stripes' } },
  { id: 'pro-sunrise', name: 'Sunrise Glow', collection: 'Warm', pack: 'free', description: 'Coral light with a soft peach horizon.', palette: proPalettes['pro-sunrise'], pattern: { left: 'solid', right: 'stripes' } },
  { id: 'pro-apricot', name: 'Apricot', collection: 'Warm', pack: 'free', description: 'Soft orange fruit tones with creamy space.', palette: proPalettes['pro-apricot'], pattern: { left: 'stripes', right: 'stripes' } },
];

const proPalette = (id: string, name: string, collection: string, description: string, palette: { background: string; primary: string; secondary: string }, pattern?: ThemeCollection['pattern']): ThemeCollection => ({
  id, name, collection, pack: 'pro', description, palette, pattern,
});

export const proThemes: ThemeCollection[] = [
  proPalette('pro-marigold', 'Marigold', 'Warm', 'A bright golden desk full of possibility.', proPalettes['pro-marigold']),
  proPalette('pro-coral', 'Vibrant Coral', 'Vibrant', 'Confident coral with playful warmth.', proPalettes['pro-coral'], { left: 'dots', right: 'solid' }),
  proPalette('pro-peach', 'Juicy Peach', 'Warm', 'A fresh peach wash with sunny accents.', proPalettes['pro-peach'], { left: 'solid', right: 'dots' }),
  proPalette('pro-saffron', 'Saffron', 'Vibrant', 'Deep yellow warmth without the glare.', proPalettes['pro-saffron']),
  proPalette('pro-paprika', 'Paprika', 'Vibrant', 'Spiced red-orange with a grounded finish.', proPalettes['pro-paprika']),
  proPalette('pro-rose', 'Warm Rose', 'Warm', 'Rich rose pink softened for everyday plans.', proPalettes['pro-rose'], { left: 'stripes', right: 'solid' }),
  proPalette('pro-berry', 'Berry Jam', 'Vibrant', 'Juicy berry tones with a gentle backdrop.', proPalettes['pro-berry'], { left: 'solid', right: 'dots' }),
  proPalette('pro-bright-terracotta', 'Bright Terracotta', 'Warm', 'Sun-baked clay turned up a little brighter.', proPalettes['pro-bright-terracotta']),
  proPalette('pro-pomegranate', 'Pomegranate', 'Vibrant', 'A bold red-pink with a clean pale canvas.', proPalettes['pro-pomegranate'], { left: 'dots', right: 'solid' }),
  proPalette('pro-sunset', 'Sunset', 'Vibrant', 'Orange, coral, and peach at the end of day.', proPalettes['pro-sunset']),
  proPalette('pro-cinnamon', 'Cinnamon', 'Warm', 'A cosy brown-red with soft biscuit tones.', proPalettes['pro-cinnamon']),
  proPalette('pro-honey', 'Honey', 'Warm', 'Golden warmth made calm enough for focus.', proPalettes['pro-honey'], { left: 'solid', right: 'stripes' }),
  proPalette('pro-hibiscus', 'Hibiscus', 'Vibrant', 'Tropical pink with a lively warm edge.', proPalettes['pro-hibiscus']),
  proPalette('pro-ember', 'Ember', 'Vibrant', 'A glowing red-orange for energetic days.', proPalettes['pro-ember']),
  proPalette('pro-watermelon', 'Watermelon', 'Vibrant', 'Fresh red-pink with a summery softness.', proPalettes['pro-watermelon']),
  proPalette('pro-warm-clay', 'Warm Clay', 'Warm', 'Natural clay and rose-brown studio tones.', proPalettes['pro-warm-clay']),
  proPalette('pro-golden-hour', 'Golden Hour', 'Warm', 'Honeyed sunlight across a creamy page.', proPalettes['pro-golden-hour']),
  proPalette('pro-cozy-plum', 'Cosy Plum', 'Warm', 'A warm purple-red for quiet creative time.', proPalettes['pro-cozy-plum'], { left: 'dots', right: 'stripes' }),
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