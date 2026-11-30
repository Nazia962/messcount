export const MEALS = ['breakfast', 'lunch', 'dinner'];

export const CUTOFFS = {
  breakfast: -120,
  lunch: 540,
  dinner: 900
};

const IST = 330 * 60000;
const DAY = 86400000;

export function istDay(now, offset = 0) {
  return new Date(now + IST + offset * DAY)
    .toISOString()
    .slice(0, 10);
}

export function cutoffTime(day, meal) {
  return Date.parse(day + 'T00:00:00Z')
    - IST + CUTOFFS[meal] * 60000;
}

export const isOpen = (day, meal, now) =>
  now < cutoffTime(day, meal);

export const eating = (strength, skips) =>
  Math.max(0, strength - skips);
