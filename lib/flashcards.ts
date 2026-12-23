'use client';

import { useCallback, useSyncExternalStore } from 'react';
import { schedule, type CardState, type Rating } from '@/lib/srs';

// Review state of every card, kept in this browser only.
const KEY = 'studyhub:cards:v1';
const EVENT = 'studyhub:cards';
const EMPTY: Record<string, CardState> = {};

let cachedRaw: string | null | undefined;
let cached: Record<string, CardState> = EMPTY;

function read(): Record<string, CardState> {
  if (typeof window === 'undefined') return EMPTY;
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(KEY);
  } catch {
    return EMPTY;
  }
  if (raw === cachedRaw) return cached;
  cachedRaw = raw;
  try {
    const parsed = raw ? JSON.parse(raw) : null;
    cached = parsed && typeof parsed === 'object' ? parsed : EMPTY;
  } catch {
    cached = EMPTY;
  }
  return cached;
}

function write(next: Record<string, CardState>) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Storage blocked or full: reviews are not saved.
  }
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener('storage', onChange);
  };
}

export function useCardStates() {
  const states = useSyncExternalStore(subscribe, read, () => EMPTY);

  const rate = useCallback((id: string, rating: Rating) => {
    const current = read();
    write({ ...current, [id]: schedule(current[id], rating, Date.now()) });
  }, []);

  const resetCards = useCallback((ids: string[]) => {
    const current = { ...read() };
    for (const id of ids) delete current[id];
    write(current);
  }, []);

  return { states, rate, resetCards };
}
