import { useColorScheme } from 'react-native';
import colors, { getAutoSeason, maturePalettes, proPalettes, seasonalPalettes } from '@/constants/colors';
import { useDillyDoTheme } from '@/context/DillyDoContext';
import { useSubscription } from '@/lib/revenuecat';
import { freeThemes } from '@/data/proPack';

/**
 * Returns the design tokens for the current color scheme.
 *
 * The returned object contains all color tokens for the active palette
 * plus scheme-independent values like `radius`.
 *
 * Falls back to the light palette when no dark key is defined in
 * constants/colors.ts (the scaffold ships light-only by default).
 * When a sibling web artifact's dark tokens are synced into a `dark`
 * key, this hook will automatically switch palettes based on the
 * device's appearance setting.
 */
export function useColors() {
  const scheme = useColorScheme();
  type Palette = typeof colors.light;
  const { theme: selectedTheme, customPalette } = useDillyDoTheme();
  const { hasFeatureAccess } = useSubscription();
  const effectiveTheme = selectedTheme.startsWith('pro-') && !hasFeatureAccess && !freeThemes.some(item => item.id === selectedTheme) ? 'spring' : selectedTheme;
  const season = effectiveTheme === 'auto' ? getAutoSeason() : effectiveTheme;
  if (selectedTheme === 'custom' && customPalette) return { ...customPalette, radius: colors.radius, season: 'custom', seasonalIcon: 'color-palette-outline' };
  const palette =
    season in seasonalPalettes
      ? ({ ...seasonalPalettes[season as keyof typeof seasonalPalettes], tint: seasonalPalettes[season as keyof typeof seasonalPalettes].primary, text: seasonalPalettes[season as keyof typeof seasonalPalettes].foreground } as Palette)
      : season in maturePalettes
      ? ({ ...maturePalettes[season as keyof typeof maturePalettes], tint: maturePalettes[season as keyof typeof maturePalettes].primary, text: maturePalettes[season as keyof typeof maturePalettes].foreground } as Palette)
      : season in proPalettes
      ? ({ ...proPalettes[season as keyof typeof proPalettes], tint: proPalettes[season as keyof typeof proPalettes].primary, text: proPalettes[season as keyof typeof proPalettes].foreground } as Palette)
      :
    scheme === 'dark' && 'dark' in colors
      ? (colors.dark as Palette)
      : colors.light;
  const seasonalIcon = season === 'spring' ? 'flower-outline' : season === 'summer' ? 'sunny-outline' : season === 'fall' ? 'leaf-outline' : season === 'winter' ? 'snow-outline' : season === 'christmas' ? 'star-outline' : season === 'easter' ? 'ellipse-outline' : 'sparkles-outline';
  return { ...palette, radius: colors.radius, season, seasonalIcon };
}
