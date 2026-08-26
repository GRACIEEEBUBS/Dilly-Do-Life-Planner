export type DaySection = 'morning' | 'extra' | 'evening';

type SectionableIdea = {
  name: string;
  category?: string;
  tags?: string[];
};

export const daySections: Array<{ key: DaySection; title: string; subtitle: string }> = [
  { key: 'morning', title: 'Morning', subtitle: 'Fresh-start ideas for gentle energy and momentum.' },
  { key: 'extra', title: 'Extra', subtitle: 'Projects, outings, and creative things for open pockets of time.' },
  { key: 'evening', title: 'Evening', subtitle: 'Slower ideas for winding down and enjoying the end of the day.' },
];

export function daySectionFor(item: SectionableIdea): DaySection {
  const text = `${item.name} ${item.category ?? ''} ${(item.tags ?? []).join(' ')}`.toLowerCase();
  if (/(journal|read|puzzle|crossword|self-care|self care|makeup|nail|scrub|sing|song|guitar|piano|knit|calligraph|colour by number|color by number|time capsule|relax|reflection|calm|room styling|story)/.test(text)) return 'evening';
  if (/(gym|workout|yoga|hike|hiking|garden|bird|market|picnic|paddle|berry|climb|sunny|tanning|movement|wellness|outdoor|nature|oat)/.test(text)) return 'morning';
  return 'extra';
}

export function groupByDaySection<T extends SectionableIdea>(items: T[]): Record<DaySection, T[]> {
  return items.reduce<Record<DaySection, T[]>>((groups, item) => {
    groups[daySectionFor(item)].push(item);
    return groups;
  }, { morning: [], extra: [], evening: [] });
}