import type { Activity } from '../context/DillyDoContext';

export const crazyDayKinds = [
  { value: 'slow', label: 'Slow', count: 3 },
  { value: 'lazy', label: 'Lazy', count: 3 },
  { value: 'fun-packed', label: 'Fun packed', count: 6 },
  { value: 'active', label: 'Active', count: 5 },
  { value: 'cozy', label: 'Cozy', count: 4 },
] as const;
export type CrazyDayKind = typeof crazyDayKinds[number]['value'];
export type CrazyDayAnswers = { kind: CrazyDayKind; goals: string };
export const splitDayGoals = (text: string) => [...new Set(text.split(/[\n,;]+/).map(goal => goal.trim()).filter(Boolean))];

const moodWords: Record<CrazyDayKind, RegExp> = {
  slow: /calm|gentle|mindful|read|walk|stretch|journal|nature|tea/,
  lazy: /easy|relax|listen|read|movie|puzzle|rest|cozy|cosy/,
  'fun-packed': /fun|friend|game|explor|visit|craft|adventure|dance|social/,
  active: /outdoor|hike|hiking|walk|run|gym|workout|fitness|bike|cycle|cycling|dance|sport|movement|climb/,
  cozy: /indoor|cozy|cosy|bake|baking|tea|read|knit|journal|cook|craft|candle/,
};

export function crazyDayMatchScore(item: Activity, answers: CrazyDayAnswers) {
  const text = `${item.name} ${item.description} ${item.category} ${(item.tags ?? []).join(' ')}`.toLowerCase();
  const tokens = answers.goals.toLowerCase().match(/[a-z]{4,}/g) ?? [];
  let score = moodWords[answers.kind].test(text) ? 10 : 0;
  if ((answers.kind === 'cozy' || answers.kind === 'lazy') && item.indoor) score += 5;
  if (answers.kind === 'active' && !item.indoor) score += 5;
  if ((answers.kind === 'slow' || answers.kind === 'lazy') && item.difficulty?.toLowerCase() === 'easy') score += 3;
  return score + Math.min(4, tokens.filter(token => text.includes(token)).length) * 2;
}

export function personalizeCrazyDay(ideas: Activity[], answers?: CrazyDayAnswers): Activity[] {
  if (!answers) return ideas;
  const goals: Activity[] = splitDayGoals(answers.goals).map((name, index) => ({
    id: `crazy-goal-${index}`, name, description: 'A goal you asked to get done today. Adjust its time or details in your plan.',
    category: 'Personal', time: '1 hour', cost: 'Your choice', indoor: true, group: false, icon: 'checkmark-circle-outline',
  }));
  const count = Math.max(crazyDayKinds.find(kind => kind.value === answers.kind)!.count, goals.length);
  const matchingIdeas = ideas
    .filter(idea => !goals.some(goal => goal.name.toLowerCase() === idea.name.toLowerCase()))
    .sort((a, b) => crazyDayMatchScore(b, answers) - crazyDayMatchScore(a, answers));
  return [...goals, ...matchingIdeas].slice(0, count);
}
