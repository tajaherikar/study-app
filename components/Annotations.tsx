'use client';

import { useEffect, useMemo, useState } from 'react';
import { useNotes, type Highlight } from '@/lib/notes';

const NAME = 'studyhub-highlight';
const STYLE_ID = 'studyhub-highlight-style';

interface HighlightRegistry {
  set(name: string, highlight: unknown): void;
  delete(name: string): void;
}
type HighlightCtor = new (...ranges: Range[]) => unknown;

function registry(): { highlights: HighlightRegistry; Highlight: HighlightCtor } | null {
  const css = (globalThis as { CSS?: { highlights?: HighlightRegistry } }).CSS;
  const ctor = (globalThis as { Highlight?: HighlightCtor }).Highlight;
  return css?.highlights && ctor ? { highlights: css.highlights, Highlight: ctor } : null;
}

/** Text nodes of an element in order, with the offset of each inside the element's text. */
function textNodes(root: Element) {
  const nodes: { node: Text; start: number }[] = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let offset = 0;
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    nodes.push({ node: n as Text, start: offset });
    offset += (n as Text).length;
  }
  return { nodes, text: nodes.map((x) => x.node.data).join('') };
}

function locate(nodes: { node: Text; start: number }[], offset: number): [Text, number] | null {
  for (let i = nodes.length - 1; i >= 0; i--) {
    if (offset >= nodes[i].start) return [nodes[i].node, offset - nodes[i].start];
  }
  return null;
}

function rangeFor(block: Element, h: Highlight): Range | null {
  const { nodes, text } = textNodes(block);
  let from = -1;
  for (let i = 0; i <= h.occurrence; i++) {
    from = text.indexOf(h.quote, from + 1);
    if (from === -1) return null;
  }
  const a = locate(nodes, from);
  const b = locate(nodes, from + h.quote.length - 1);
  if (!a || !b) return null;
  const range = document.createRange();
  range.setStart(a[0], a[1]);
  range.setEnd(b[0], b[1] + 1);
  return range;
}

interface Props {
  subtopicId: string;
  topicId: string;
  title: string;
  /** Changes whenever different blocks are on screen, so highlights are painted again. */
  renderKey: string;
}

/** Paints saved highlights and offers a "Highlight" button for the current text selection. */
export function LessonHighlighter({ subtopicId, topicId, title, renderKey }: Props) {
  const { state, addHighlight } = useNotes();
  const [button, setButton] = useState<{ x: number; y: number } | null>(null);
  const supported = useMemo(() => registry() !== null, []);
  const highlights = state[subtopicId]?.highlights;

  // Paint.
  useEffect(() => {
    const reg = registry();
    if (!reg) return;
    // The ::highlight() rule lives here, not in globals.css: the CSS toolchain cannot parse that pseudo-element yet.
    if (!document.getElementById(STYLE_ID)) {
      const style = document.createElement('style');
      style.id = STYLE_ID;
      style.textContent = `::highlight(${NAME}) { background-color: #f6df8a; color: #172d42; }`;
      document.head.appendChild(style);
    }
    const ranges: Range[] = [];
    for (const h of highlights ?? []) {
      const block = document.querySelector(`[data-block-id="${CSS.escape(h.blockId)}"]`);
      const r = block ? rangeFor(block, h) : null;
      if (r) ranges.push(r);
    }
    if (ranges.length) reg.highlights.set(NAME, new reg.Highlight(...ranges));
    else reg.highlights.delete(NAME);
    return () => reg.highlights.delete(NAME);
  }, [highlights, renderKey]);

  // Show the button when text inside one lesson block is selected.
  useEffect(() => {
    if (!supported) return;
    function onSelection() {
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed || sel.rangeCount === 0) return setButton(null);
      const range = sel.getRangeAt(0);
      const el = range.commonAncestorContainer instanceof Element ? range.commonAncestorContainer : range.commonAncestorContainer.parentElement;
      const block = el?.closest('[data-block-id]');
      const length = range.toString().length;
      if (!block || length < 3 || length > 600) return setButton(null);
      const rect = range.getBoundingClientRect();
      setButton({ x: rect.left + rect.width / 2, y: rect.top });
    }
    document.addEventListener('selectionchange', onSelection);
    return () => document.removeEventListener('selectionchange', onSelection);
  }, [supported]);

  function save() {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return;
    const range = sel.getRangeAt(0);
    const el = range.commonAncestorContainer instanceof Element ? range.commonAncestorContainer : range.commonAncestorContainer.parentElement;
    const block = el?.closest('[data-block-id]');
    if (!block) return;
    const quote = range.toString();
    const { text } = textNodes(block);
    const before = document.createRange();
    before.setStart(block, 0);
    before.setEnd(range.startContainer, range.startOffset);
    const start = before.toString().length;
    let occurrence = 0;
    for (let i = text.indexOf(quote); i !== -1 && i < start; i = text.indexOf(quote, i + 1)) occurrence++;
    addHighlight(subtopicId, { topicId, title }, { blockId: block.getAttribute('data-block-id') ?? '', quote, occurrence });
    sel.removeAllRanges();
    setButton(null);
  }

  if (!supported || !button) return null;
  return (
    <button
      type="button"
      className="highlight-fab"
      style={{ left: button.x, top: Math.max(8, button.y - 44) }}
      onMouseDown={(e) => e.preventDefault()} // keep the selection while clicking
      onClick={save}
    >
      Highlight
    </button>
  );
}

/** Notes box and the list of highlights for one lesson. */
export function LessonNotesPanel({ subtopicId, topicId, title }: { subtopicId: string; topicId: string; title: string }) {
  const { state, setNote, removeHighlight } = useNotes();
  const lesson = state[subtopicId];
  const meta = { topicId, title };
  const [draft, setDraft] = useState<string | null>(null);
  const value = draft ?? lesson?.note ?? '';

  return (
    <section className="surface-panel notes-panel" aria-labelledby="my-notes">
      <h2 id="my-notes">My notes</h2>
      <textarea
        className="search-input notes-input"
        rows={4}
        value={value}
        placeholder="Your own summary, questions, things to revisit. Saved in this browser."
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => {
          if (draft !== null) setNote(subtopicId, meta, draft);
          setDraft(null);
        }}
        aria-label="Notes for this lesson"
      />
      {lesson && lesson.highlights.length > 0 && (
        <>
          <h3>Highlights ({lesson.highlights.length})</h3>
          <ul className="highlight-list">
            {lesson.highlights.map((h) => (
              <li key={h.id}>
                <q>{h.quote.length > 160 ? `${h.quote.slice(0, 160)}\u2026` : h.quote}</q>
                <button type="button" className="example-copy" onClick={() => removeHighlight(subtopicId, meta, h.id)}>
                  Remove
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
      <p className="quiet-meta">Select text in the lesson and press Highlight to mark it. Everything stays on this device.</p>
    </section>
  );
}
