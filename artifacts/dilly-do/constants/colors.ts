/** Semantic design tokens shared across Dilly Do. */

const colors = {
  light: {
    // Legacy aliases (kept for backward compatibility)
    text: '#2f2a2b',
    tint: '#df7d87',

    // Core surfaces
    background: '#fbf7f1',
    foreground: '#2f2a2b',

    // Cards / elevated surfaces
    card: '#fffdfa',
    cardForeground: '#2f2a2b',

    // Primary action color (buttons, links, active states)
    primary: '#df7d87',
    primaryForeground: '#ffffff',

    // Secondary / less-emphasis interactive surfaces
    secondary: '#edf1e7',
    secondaryForeground: '#52604c',

    // Muted / subdued elements (dividers, timestamps, placeholders)
    muted: '#f3ebe7',
    mutedForeground: '#8e7e7c',

    // Accent highlights (badges, selected items, focus rings)
    accent: '#f4d8d7',
    accentForeground: '#8f4b54',

    // Destructive actions (delete, error states)
    destructive: '#c6545f',
    destructiveForeground: '#ffffff',

    // Borders and input outlines
    border: '#eaded8',
    input: '#eaded8',
  },
  dark: {
    text: '#fff8f3',
    tint: '#f5a0a5',
    background: '#211d1d',
    foreground: '#fff8f3',
    card: '#302828',
    cardForeground: '#fff8f3',
    primary: '#f5a0a5',
    primaryForeground: '#3a2025',
    secondary: '#394336',
    secondaryForeground: '#e7f0da',
    muted: '#3a3030',
    mutedForeground: '#c4aaa5',
    accent: '#57373c',
    accentForeground: '#ffd9d8',
    destructive: '#f07c87',
    destructiveForeground: '#35181d',
    border: '#493b3b',
    input: '#493b3b',
  },

  // Border radius (in px). Sync from the sibling web artifact's --radius
  // CSS variable. This value applies to cards, buttons, inputs, and modals.
  radius: 18,
};

export default colors;

/** The More hub's starting look; user-selected palettes replace this pair. */
export const moreHubDefault = { primary: '#884958', soft: '#f4d9e0', cream: '#fffaf3' };

export type SeasonName = 'classic' | 'spring' | 'summer' | 'fall' | 'winter' | 'christmas' | 'easter' | 'auto';
export type SeasonalName = 'spring' | 'summer' | 'fall' | 'christmas';
export type MatureThemeName = 'ink' | 'olive' | 'terracotta' | 'coastal' | 'plum';
export type ProThemeName =
  | 'pro-sunrise' | 'pro-marigold' | 'pro-coral' | 'pro-peach' | 'pro-saffron'
  | 'pro-paprika' | 'pro-rose' | 'pro-berry' | 'pro-bright-terracotta' | 'pro-apricot'
  | 'pro-pomegranate' | 'pro-sunset' | 'pro-cinnamon' | 'pro-honey' | 'pro-hibiscus'
  | 'pro-ember' | 'pro-watermelon' | 'pro-warm-clay' | 'pro-golden-hour' | 'pro-cozy-plum';
export type ThemeName = SeasonName | MatureThemeName | ProThemeName | 'custom';
export const seasonalPalettes = {
  spring: { background: '#fcfaf3', foreground: '#302b31', card: '#fffefa', cardForeground: '#302b31', primary: '#d98297', primaryForeground: '#ffffff', secondary: '#e8f1e3', secondaryForeground: '#52604c', muted: '#f3ece7', mutedForeground: '#8e7e7c', accent: '#f4d9e0', accentForeground: '#8f4b54', destructive: '#c6545f', destructiveForeground: '#ffffff', border: '#eaded8', input: '#eaded8' },
  summer: { background: '#f7fcfb', foreground: '#203334', card: '#ffffff', cardForeground: '#203334', primary: '#47aeb2', primaryForeground: '#ffffff', secondary: '#f9e8b5', secondaryForeground: '#675222', muted: '#eaf3f2', mutedForeground: '#728887', accent: '#f8dfad', accentForeground: '#795b2b', destructive: '#c6545f', destructiveForeground: '#ffffff', border: '#d8e9e6', input: '#d8e9e6' },
  fall: { background: '#fbf5ed', foreground: '#3a2d29', card: '#fffaf3', cardForeground: '#3a2d29', primary: '#884958', primaryForeground: '#ffffff', secondary: '#f1e5d1', secondaryForeground: '#624b39', muted: '#f2e9df', mutedForeground: '#907c70', accent: '#eed4c8', accentForeground: '#783e4b', destructive: '#b9514b', destructiveForeground: '#ffffff', border: '#eadbce', input: '#eadbce' },
  winter: { background: '#f6f9fb', foreground: '#28343a', card: '#ffffff', cardForeground: '#28343a', primary: '#8273a7', primaryForeground: '#ffffff', secondary: '#dbeef5', secondaryForeground: '#465d70', muted: '#edf1f4', mutedForeground: '#819199', accent: '#ddd9ef', accentForeground: '#625987', destructive: '#bd626b', destructiveForeground: '#ffffff', border: '#dce6ea', input: '#dce6ea' },
  christmas: { background: '#fbf7ef', foreground: '#302c29', card: '#fffdf8', cardForeground: '#302c29', primary: '#9a4d53', primaryForeground: '#ffffff', secondary: '#e4eee3', secondaryForeground: '#48604e', muted: '#f2e9dc', mutedForeground: '#8b7d70', accent: '#ead9b1', accentForeground: '#765b29', destructive: '#a9424c', destructiveForeground: '#ffffff', border: '#e7dacc', input: '#e7dacc' },
  easter: { background: '#fffaf5', foreground: '#342f36', card: '#fffefa', cardForeground: '#342f36', primary: '#a686c1', primaryForeground: '#ffffff', secondary: '#e4f0df', secondaryForeground: '#566653', muted: '#f5ebe9', mutedForeground: '#91848a', accent: '#f4dc9a', accentForeground: '#7d6330', destructive: '#c65d6d', destructiveForeground: '#ffffff', border: '#ecdfdc', input: '#ecdfdc' },
} as const;

export const maturePalettes = {
  ink: { background: '#F6F7F8', foreground: '#263238', card: '#FFFFFF', cardForeground: '#263238', primary: '#506A78', primaryForeground: '#FFFFFF', secondary: '#E6ECEF', secondaryForeground: '#3F5662', muted: '#EDEFF0', mutedForeground: '#718087', accent: '#DCE5E9', accentForeground: '#3C5663', destructive: '#B95358', destructiveForeground: '#FFFFFF', border: '#D8E0E4', input: '#D8E0E4' },
  olive: { background: '#F7F7F0', foreground: '#30352B', card: '#FFFFFA', cardForeground: '#30352B', primary: '#697657', primaryForeground: '#FFFFFF', secondary: '#E7EBDD', secondaryForeground: '#536044', muted: '#EFF0E9', mutedForeground: '#7F8775', accent: '#E6DEC9', accentForeground: '#6C5C3F', destructive: '#B85D56', destructiveForeground: '#FFFFFF', border: '#DDE1D3', input: '#DDE1D3' },
  terracotta: { background: '#FBF6F0', foreground: '#392E29', card: '#FFFCF7', cardForeground: '#392E29', primary: '#B86F5A', primaryForeground: '#FFFFFF', secondary: '#F0E5D8', secondaryForeground: '#735A4B', muted: '#F4ECE4', mutedForeground: '#947E70', accent: '#EAD2C0', accentForeground: '#7C4E3C', destructive: '#B94E50', destructiveForeground: '#FFFFFF', border: '#E9D9CC', input: '#E9D9CC' },
  coastal: { background: '#F2F8F8', foreground: '#263B3D', card: '#FCFFFF', cardForeground: '#263B3D', primary: '#4E8587', primaryForeground: '#FFFFFF', secondary: '#DFEFED', secondaryForeground: '#416968', muted: '#E9F1F0', mutedForeground: '#718A89', accent: '#D9E5E8', accentForeground: '#42616A', destructive: '#B7555A', destructiveForeground: '#FFFFFF', border: '#D2E4E1', input: '#D2E4E1' },
  plum: { background: '#F8F5F8', foreground: '#382F3A', card: '#FFFCFF', cardForeground: '#382F3A', primary: '#80627E', primaryForeground: '#FFFFFF', secondary: '#EEE5EE', secondaryForeground: '#665368', muted: '#F1EBF1', mutedForeground: '#897C8A', accent: '#E7D9E1', accentForeground: '#704C61', destructive: '#B95362', destructiveForeground: '#FFFFFF', border: '#E3D8E4', input: '#E3D8E4' },
} as const;

const warmPalette = (background: string, primary: string, secondary: string, accent: string) => ({
  background,
  foreground: '#352724',
  card: '#FFFDFC',
  cardForeground: '#352724',
  primary,
  primaryForeground: readableForeground(primary),
  secondary,
  secondaryForeground: readableForeground(secondary),
  muted: '#F5EAE5',
  mutedForeground: '#816E68',
  accent,
  accentForeground: readableForeground(accent),
  destructive: '#B94F59',
  destructiveForeground: '#FFFFFF',
  border: '#E9D7CF',
  input: '#E9D7CF',
});

export const proPalettes = {
  'pro-sunrise': warmPalette('#FFF7F0', '#E76F51', '#F8C9A8', '#F4A261'),
  'pro-marigold': warmPalette('#FFF9E8', '#D88700', '#F7D889', '#E9A820'),
  'pro-coral': warmPalette('#FFF3F0', '#E85D75', '#F7B5A7', '#F28C78'),
  'pro-peach': warmPalette('#FFF7F2', '#D97855', '#F7CCB6', '#F2A97F'),
  'pro-saffron': warmPalette('#FFF8E5', '#C77A00', '#F5D27D', '#EAAE2F'),
  'pro-paprika': warmPalette('#FFF4EF', '#C94C35', '#EFB09E', '#DF765A'),
  'pro-rose': warmPalette('#FFF4F6', '#C8526F', '#F0B5C2', '#DC7892'),
  'pro-berry': warmPalette('#FFF3F5', '#A93E62', '#E8A7B9', '#C85B7B'),
  'pro-bright-terracotta': warmPalette('#FFF5EE', '#C76143', '#EEB89E', '#DE8060'),
  'pro-apricot': warmPalette('#FFF8F0', '#D77A3F', '#F4CAA7', '#EFA36D'),
  'pro-pomegranate': warmPalette('#FFF1F1', '#B9364D', '#E9A3AB', '#D45E6B'),
  'pro-sunset': warmPalette('#FFF4EC', '#D95D39', '#F2B196', '#ED8A5B'),
  'pro-cinnamon': warmPalette('#FFF6EF', '#A85B3D', '#E4B9A3', '#C77D5D'),
  'pro-honey': warmPalette('#FFFAEA', '#B97900', '#F2D991', '#D9A72E'),
  'pro-hibiscus': warmPalette('#FFF2F5', '#C13D68', '#EAA9BC', '#D96186'),
  'pro-ember': warmPalette('#FFF2EC', '#B9472E', '#E6A18B', '#D26745'),
  'pro-watermelon': warmPalette('#FFF3F2', '#E04D5F', '#F5B1A7', '#EA7B78'),
  'pro-warm-clay': warmPalette('#FFF6F0', '#A9674D', '#E7C0AD', '#C58468'),
  'pro-golden-hour': warmPalette('#FFF8E9', '#C78412', '#F3D59A', '#E3A948'),
  'pro-cozy-plum': warmPalette('#FFF3F6', '#88455F', '#DDB2C0', '#AD647E'),
} as const;

export const seasonLabels: Record<SeasonName, string> = {
  classic: 'Classic',
  spring: 'Spring',
  summer: 'Summer',
  fall: 'Fall',
  winter: 'Winter',
  christmas: 'Christmas',
  easter: 'Easter',
  auto: 'Auto season',
};

export const matureLabels: Record<MatureThemeName, string> = {
  ink: 'Ink & Stone',
  olive: 'Soft Olive',
  terracotta: 'Quiet Terracotta',
  coastal: 'Calm Coastal',
  plum: 'Dusty Plum',
};

export const customThemeSwatches = {
  backgrounds: ['#FCFAF6', '#F5F8F7', '#F7F5F8', '#F8F5F0', '#F3F7FA', '#FFF8F0', '#F6F7F2', '#F2F7F5', '#FAF5F2', '#F5F4FA', '#F8F8F2', '#F2F6FA', '#FFF9F4', '#F4F8F3', '#FAF3F7'],
  primaries: ['#556B78', '#6E7959', '#B26D59', '#4E8587', '#80627E', '#A36572', '#8A6A4A', '#59758D', '#72805B', '#9A5F57', '#6E617E', '#4C7771', '#7C684F', '#A15F78', '#52647A', '#8B6658'],
  accents: ['#E6ECEF', '#E6EBDD', '#EAD4C5', '#DCEBEC', '#E8DDE8', '#EBD8DC', '#EFE2C9', '#DDE6F0', '#E3EBD6', '#F0D9D2', '#E2DCEF', '#D8EAE5', '#E9E0D2', '#EEDAE5', '#D9E2ED', '#E8D9CE'],
} as const;

export function readableForeground(background: string) {
  const hex = background.replace('#', '');
  const [r, g, b] = [hex.slice(0, 2), hex.slice(2, 4), hex.slice(4, 6)].map(value => parseInt(value, 16) / 255);
  const linear = [r, g, b].map(value => value <= 0.03928 ? value / 12.92 : Math.pow((value + 0.055) / 1.055, 2.4));
  const luminance = 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
  return luminance > 0.42 ? '#2F2525' : '#FFFFFF';
}

export function getAutoSeason(date = new Date()): SeasonalName {
  const month = date.getMonth();
  if (month === 10) return date.getDate() <= 15 ? 'fall' : 'christmas';
  if (month === 11 || month === 0) return 'christmas';
  if (month >= 1 && month <= 4) return 'spring';
  if (month >= 5 && month <= 7) return 'summer';
  return 'fall';
}
