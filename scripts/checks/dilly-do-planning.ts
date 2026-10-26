// Cross-workspace regression checks, run with @workspace/scripts' tsx.
import assert from 'node:assert/strict';
import { crazyDayKinds, crazyDayMatchScore, personalizeCrazyDay, splitDayGoals } from '../../artifacts/dilly-do/data/crazyDay';
import { isIdeaAvailable, seasonalAvailability } from '../../artifacts/dilly-do/data/seasonalAvailability';
import type { Activity } from '../../artifacts/dilly-do/context/DillyDoContext';

const ideas: Activity[] = Array.from({ length: 6 }, (_, index) => ({
  id: `idea-${index}`, name: `Activity ${index}`, description: '', category: 'Hobby',
  time: '1 hour', cost: 'Free', indoor: true, group: false, icon: 'leaf-outline',
}));
assert.deepEqual(splitDayGoals(' homework, tidy room\nwalk; homework '), ['homework', 'tidy room', 'walk']);
for (const kind of crazyDayKinds) {
  const day = personalizeCrazyDay(ideas, { kind: kind.value, goals: 'Finish homework, tidy room' });
  assert.equal(day.length, kind.count);
  assert.deepEqual(day.slice(0, 2).map(item => item.name), ['Finish homework', 'tidy room']);
  assert.equal(new Set(day.map(item => item.id)).size, day.length);
}
assert.equal(personalizeCrazyDay(ideas, { kind: 'slow', goals: 'One, Two, Three, Four, Five, Six' }).length, 6);
assert.equal(personalizeCrazyDay(ideas).length, 6);
const workout = { ...ideas[0], name: 'Outdoor workout', indoor: false };
const reading = { ...ideas[1], name: 'Cozy indoor reading with tea' };
assert.ok(crazyDayMatchScore(workout, { kind: 'active', goals: 'exercise' }) > crazyDayMatchScore(reading, { kind: 'active', goals: 'exercise' }));
assert.ok(crazyDayMatchScore(reading, { kind: 'cozy', goals: 'rest' }) > crazyDayMatchScore(workout, { kind: 'cozy', goals: 'rest' }));
assert.equal(personalizeCrazyDay([...ideas, reading], { kind: 'cozy', goals: 'Finish homework' })[1].name, reading.name);
// Seasonal eligibility is applied before matching search text, just as in Discover.
const winterHobby = { name: 'Winter snow activities', availability: seasonalAvailability('winter') };
const springHobby = { name: 'Spring flower activities', availability: seasonalAvailability('spring') };
const october = new Date(2026, 9, 26, 12);
for (const query of ['winter', 'snow', 'activities']) {
  const results = [winterHobby, springHobby].filter(item => isIdeaAvailable(item, october)).filter(item => item.name.toLowerCase().includes(query));
  assert.equal(results.length, 0);
}
assert.equal(isIdeaAvailable(winterHobby, new Date(2026, 11, 15, 12)), true);
assert.equal(isIdeaAvailable(winterHobby, october), false);
console.log('Passed: all five day types, typed goals and deduplication, mood matching, and seasonal search eligibility.');
