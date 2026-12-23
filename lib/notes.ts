'use client';

import { useCallback, useSyncExternalStore } from 'react';

// Highlights and notes, kept in this browser only.
const KEY = 'studyhub:notes:v1';
const EVENT = 'studyhub:notes';

export interface Highlight {
  id: string;
  blockId: string;
  quote: string; // the selected text
  occurrence: number; // which occurrence of the quote inside the block (0-based)
  at: string;
}

export interface LessonNotes {
  topicId: string;
  title: string;
  highlights: Highlight[];
  note: string;
  noteAt: string | null;
}

export type NotesState = Record<string, LessonNotes>; // keyed by subtopicId

const EMPTY: NotesState = {};
let cachedRaw: string | null | undefined;
let cached: NotesState = EMPTY;

function read(): NotesState {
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

function write(next: NotesState) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Storage blocked or full: nothing is saved.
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

export function useNotes() {
  const state = useSyncExternalStore(subscribe, read, () => EMPTY);

  const update = useCallback(
    (subtopicId: string, meta: { topicId: string; title: string }, change: (l: LessonNotes) => LessonNotes) => {
      const current = read();
      const lesson = current[subtopicId] ?? { ...meta, highlights: [], note: '', noteAt: null };
      const next = change({ ...lesson, ...meta });
      const empty = next.highlights.length === 0 && next.note.trim() === '';
      const copy = { ...current };
      if (empty) delete copy[subtopicId];
      else copy[subtopicId] = next;
      write(copy);
    },
    []
  );

  const addHighlight = useCallback(
    (subtopicId: string, meta: { topicId: string; title: string }, h: Omit<Highlight, 'id' | 'at'>) =>
      update(subtopicId, meta, (l) => ({
        ...l,
        highlights: [...l.highlights, { ...h, id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, at: new Date().toISOString() }],
      })),
    [update]
  );

  const removeHighlight = useCallback(
    (subtopicId: string, meta: { topicId: string; title: string }, id: string) =>
      update(subtopicId, meta, (l) => ({ ...l, highlights: l.highlights.filter((h) => h.id !== id) })),
    [update]
  );

  const setNote = useCallback(
    (subtopicId: string, meta: { topicId: string; title: string }, note: string) =>
      update(subtopicId, meta, (l) => ({ ...l, note, noteAt: note.trim() ? new Date().toISOString() : null })),
    [update]
  );

  const clearAll = useCallback(() => write(EMPTY), []);

  return { state, addHighlight, removeHighlight, setNote, clearAll };
}
