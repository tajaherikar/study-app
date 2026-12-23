// A small spaced-repetition scheduler (SM-2 style). Pure functions, no browser APIs.

export type Rating = 'again' | 'hard' | 'good' | 'easy';

export interface CardState {
  ease: number; // growth factor of the interval, starts at 2.5, never below 1.3
  interval: number; // days until the next review
  reps: number; // successful reviews in a row
  due: number; // timestamp in ms
}

export const DAY = 24 * 60 * 60 * 1000;
const MINUTE = 60 * 1000;

export function schedule(prev: CardState | undefined, rating: Rating, now: number): CardState {
  const s = prev ?? { ease: 2.5, interval: 0, reps: 0, due: now };
  switch (rating) {
    case 'again':
      return { ease: Math.max(1.3, s.ease - 0.2), interval: 0, reps: 0, due: now + 10 * MINUTE };
    case 'hard': {
      const interval = Math.max(1, Math.round(Math.max(s.interval, 1) * 1.2));
      return { ease: Math.max(1.3, s.ease - 0.15), interval, reps: s.reps + 1, due: now + interval * DAY };
    }
    case 'good': {
      const interval = s.reps === 0 ? 1 : s.reps === 1 ? 3 : Math.round(s.interval * s.ease);
      return { ease: s.ease, interval, reps: s.reps + 1, due: now + interval * DAY };
    }
    case 'easy': {
      const base = s.reps === 0 ? 3 : Math.round(Math.max(s.interval, 1) * s.ease);
      const interval = Math.max(base + 1, Math.round(base * 1.3));
      return { ease: s.ease + 0.15, interval, reps: s.reps + 1, due: now + interval * DAY };
    }
  }
}

/** Order a session: due cards (most overdue first), then up to `newLimit` unseen cards. */
export function buildQueue<T extends { id: string }>(
  cards: T[],
  states: Record<string, CardState>,
  now: number,
  newLimit = 10,
  dueLimit = 50
): { queue: T[]; due: number; fresh: number; scheduled: number } {
  const due = cards
    .filter((c) => states[c.id] && states[c.id].due <= now)
    .sort((a, b) => states[a.id].due - states[b.id].due);
  const fresh = cards.filter((c) => !states[c.id]);
  const scheduled = cards.length - due.length - fresh.length;
  return {
    queue: [...due.slice(0, dueLimit), ...fresh.slice(0, newLimit)],
    due: due.length,
    fresh: fresh.length,
    scheduled,
  };
}
