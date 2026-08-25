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
