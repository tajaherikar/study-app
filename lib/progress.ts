'use client';

import { useCallback, useSyncExternalStore } from 'react';

// Learning progress lives in the browser (localStorage): the site is a static
// export with no accounts, so nothing leaves the device.
const KEY = 'studyhub:progress:v1';
const EVENT = 'studyhub:progress';

export interface ProgressState {
  completed: Record<string, string>; // subtopicId -> ISO completion time
  last: { topicId: string; subtopicId: string; title: string; at: string } | null;
}

const EMPTY: ProgressState = { completed: {}, last: null };

let cachedRaw: string | null | undefined;
let cachedState: ProgressState = EMPTY;

function read(): ProgressState {
  if (typeof window === 'undefined') return EMPTY;
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(KEY);
  } catch {
    return EMPTY;
  }
  if (raw === cachedRaw) return cachedState;
  cachedRaw = raw;
  try {
    const parsed = raw ? JSON.parse(raw) : null;
    cachedState = {
      completed:
        parsed && typeof parsed.completed === 'object' && parsed.completed ? parsed.completed : {},
      last: parsed?.last ?? null,
    };
  } catch {
    cachedState = EMPTY;
  }
  return cachedState;
}

function write(next: ProgressState) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Storage full or blocked (private mode): progress is simply not saved.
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

export function useProgress() {
  const state = useSyncExternalStore(subscribe, read, () => EMPTY);

  const setCompleted = useCallback((subtopicId: string, done: boolean) => {
    const current = read();
    const completed = { ...current.completed };
    if (done) completed[subtopicId] = new Date().toISOString();
    else delete completed[subtopicId];
    write({ ...current, completed });
  }, []);

  const visit = useCallback((topicId: string, subtopicId: string, title: string) => {
    const current = read();
    if (current.last?.subtopicId === subtopicId) return;
    write({ ...current, last: { topicId, subtopicId, title, at: new Date().toISOString() } });
  }, []);

  const reset = useCallback(() => write(EMPTY), []);

  return { state, setCompleted, visit, reset };
}
