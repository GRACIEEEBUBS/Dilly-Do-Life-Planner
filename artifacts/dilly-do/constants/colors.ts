/**
 * Semantic design tokens for the mobile app.
 *
 * These tokens mirror the naming conventions used in web artifacts (index.css)
 * so that multi-artifact projects share a cohesive visual identity.
 *
 * Replace the placeholder values below with values that match the project's
 * brand. If a sibling web artifact exists, read its index.css and convert the
 * HSL values to hex so both artifacts use the same palette.
 *
 * To add dark mode, add a `dark` key with the same token names.
 * The useColors() hook will automatically pick it up.
 */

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

export type SeasonName = 'classic' | 'spring' | 'summer' | 'fall' | 'winter' | 'christmas' | 'easter' | 'auto';
export const seasonalPalettes = {
  spring: { background: '#fcfaf3', foreground: '#302b31', card: '#fffefa', cardForeground: '#302b31', primary: '#d98297', primaryForeground: '#ffffff', secondary: '#e8f1e3', secondaryForeground: '#52604c', muted: '#f3ece7', mutedForeground: '#8e7e7c', accent: '#f4d9e0', accentForeground: '#8f4b54', destructive: '#c6545f', destructiveForeground: '#ffffff', border: '#eaded8', input: '#eaded8' },
  summer: { background: '#f7fcfb', foreground: '#203334', card: '#ffffff', cardForeground: '#203334', primary: '#47aeb2', primaryForeground: '#ffffff', secondary: '#e3f3f1', secondaryForeground: '#376665', muted: '#eaf3f2', mutedForeground: '#728887', accent: '#f8dfad', accentForeground: '#795b2b', destructive: '#c6545f', destructiveForeground: '#ffffff', border: '#d8e9e6', input: '#d8e9e6' },
  fall: { background: '#fbf5ed', foreground: '#3a2d29', card: '#fffaf3', cardForeground: '#3a2d29', primary: '#c46d52', primaryForeground: '#ffffff', secondary: '#e6e7d7', secondaryForeground: '#59604b', muted: '#f2e9df', mutedForeground: '#907c70', accent: '#f2d4ba', accentForeground: '#8a4d38', destructive: '#b9514b', destructiveForeground: '#ffffff', border: '#eadbce', input: '#eadbce' },
  winter: { background: '#f6f9fb', foreground: '#28343a', card: '#ffffff', cardForeground: '#28343a', primary: '#6f9fbd', primaryForeground: '#ffffff', secondary: '#e7eef1', secondaryForeground: '#536a72', muted: '#edf1f4', mutedForeground: '#819199', accent: '#ddd9ef', accentForeground: '#625987', destructive: '#bd626b', destructiveForeground: '#ffffff', border: '#dce6ea', input: '#dce6ea' },
  christmas: { background: '#fbf7ef', foreground: '#302c29', card: '#fffdf8', cardForeground: '#302c29', primary: '#9a4d53', primaryForeground: '#ffffff', secondary: '#e4eee3', secondaryForeground: '#48604e', muted: '#f2e9dc', mutedForeground: '#8b7d70', accent: '#ead9b1', accentForeground: '#765b29', destructive: '#a9424c', destructiveForeground: '#ffffff', border: '#e7dacc', input: '#e7dacc' },
  easter: { background: '#fffaf5', foreground: '#342f36', card: '#fffefa', cardForeground: '#342f36', primary: '#a686c1', primaryForeground: '#ffffff', secondary: '#e4f0df', secondaryForeground: '#566653', muted: '#f5ebe9', mutedForeground: '#91848a', accent: '#f4dc9a', accentForeground: '#7d6330', destructive: '#c65d6d', destructiveForeground: '#ffffff', border: '#ecdfdc', input: '#ecdfdc' },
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

export function getAutoSeason(date = new Date()): Exclude<SeasonName, 'classic' | 'auto' | 'christmas' | 'easter'> {
  const month = date.getMonth();
  if (month >= 2 && month <= 4) return 'spring';
  if (month >= 5 && month <= 7) return 'summer';
  if (month >= 8 && month <= 10) return 'fall';
  return 'winter';
}
