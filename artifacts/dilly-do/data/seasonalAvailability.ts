export type SeasonalCycle = 'spring' | 'summer' | 'autumn' | 'winter';

export type SeasonalAvailability =
  | { kind: 'year-round' }
  | { kind: 'seasonal'; season: SeasonalCycle; months: number[] }
  | { kind: 'special-event'; event: 'easter' };

export const seasonMonths: Record<SeasonalCycle, number[]> = {
  spring: [3, 4, 5],
  summer: [6, 7, 8],
  autumn: [9, 10, 11],
  winter: [12, 1, 2],
};

export const seasonalAvailability = (season: SeasonalCycle): SeasonalAvailability => ({
  kind: 'seasonal',
  season,
  months: seasonMonths[season],
});

export const springAvailability = seasonalAvailability('spring');
export const summerAvailability = seasonalAvailability('summer');
export const autumnAvailability = seasonalAvailability('autumn');
export const winterAvailability = seasonalAvailability('winter');
export const easterAvailability: SeasonalAvailability = { kind: 'special-event', event: 'easter' };

export const seasonLabels: Record<SeasonalCycle, string> = {
  spring: 'Spring',
  summer: 'Summer',
  autumn: 'Autumn',
  winter: 'Winter',
};

const monthAtmosphere: Record<number, string> = {
  1: 'Make room for a gentle start.',
  2: 'Keep a little warmth in your plans.',
  3: 'Notice what is beginning to grow.',
  4: 'Let a little fresh energy in.',
  5: 'Make space for bright, easy days.',
  6: 'Choose something playful for today.',
  7: 'Keep your plans sunny and unhurried.',
  8: 'Follow the light and make a small memory.',
  9: 'Ease into a softer rhythm.',
  10: 'Make something cozy and curious.',
  11: 'Gather a few small things that feel good.',
  12: 'Leave room for wonder and rest.',
};

export function getSeasonForMonth(month: number): SeasonalCycle {
  if (seasonMonths.spring.includes(month)) return 'spring';
  if (seasonMonths.summer.includes(month)) return 'summer';
  if (seasonMonths.autumn.includes(month)) return 'autumn';
  return 'winter';
}

export function getSeasonalContext(date = new Date()) {
  const month = date.getMonth() + 1;
  const season = getSeasonForMonth(month);
  return {
    month,
    season,
    label: seasonLabels[season],
    atmosphere: monthAtmosphere[month] ?? monthAtmosphere[1],
  };
}

// Anonymous Gregorian algorithm. The result is local noon so date comparisons
// stay stable across daylight-saving changes and device time zones.
export function getEasterSunday(year: number): Date {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day, 12);
}

export function isEasterWindow(date = new Date(), windowDays = 10): boolean {
  const easter = getEasterSunday(date.getFullYear());
  const calendarDay = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  const easterDay = Date.UTC(easter.getFullYear(), easter.getMonth(), easter.getDate());
  const dayDifference = (calendarDay - easterDay) / 86400000;
  return Math.abs(dayDifference) <= windowDays;
}

export function isAvailabilityActive(availability: SeasonalAvailability | undefined, date = new Date()): boolean {
  if (!availability || availability.kind === 'year-round') return true;
  if (availability.kind === 'special-event') return availability.event === 'easter' && isEasterWindow(date);
  return availability.months.includes(date.getMonth() + 1);
}

export function isIdeaAvailable(item: { availability?: SeasonalAvailability }, date = new Date()): boolean {
  return isAvailabilityActive(item.availability, date);
}