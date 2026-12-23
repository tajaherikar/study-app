'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';

interface Lesson {
  id: string;
  topicId: string;
  topic: string;
  title: string;
  description: string;
  level: string;
  blocks: [string, string][];
}
interface Question {
  id: string;
  category: string;
  level: string;
  question: string;
  text: string;
}
interface Index {
  lessons: Lesson[];
  questions: Question[];
}

const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? '';

function tokens(query: string) {
  return query
    .toLowerCase()
    .split(/[^a-z0-9#+.]+/)
    .map((t) => t.replace(/^\.+|\.+$/g, ''))
    .filter((t) => t.length > 0);
}

function count(haystack: string, needle: string, cap = 5) {
  let n = 0;
  for (let i = haystack.indexOf(needle); i !== -1 && n < cap; i = haystack.indexOf(needle, i + needle.length)) n++;
  return n;
}

/** A short piece of text around the first match of any token. */
function snippet(text: string, ts: string[]) {
  const lower = text.toLowerCase();
  let at = -1;
  for (const t of ts) {
    const i = lower.indexOf(t);
    if (i !== -1 && (at === -1 || i < at)) at = i;
  }
  if (at === -1) return text.slice(0, 140);
  const start = Math.max(0, at - 50);
  return (start > 0 ? '\u2026' : '') + text.slice(start, start + 160) + (start + 160 < text.length ? '\u2026' : '');
}

function Highlight({ text, ts }: { text: string; ts: string[] }) {
  if (ts.length === 0) return <>{text}</>;
  const escaped = ts.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const parts = text.split(new RegExp(`(${escaped.join('|')})`, 'gi'));
  return (
    <>
      {parts.map((p, i) => (i % 2 === 1 ? <mark key={i}>{p}</mark> : <span key={i}>{p}</span>))}
    </>
  );
}

export default function SearchPage() {
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState<Index | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    fetch(`${basePath}/search-index.json`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then(setIndex)
      .catch(() => setFailed(true));
  }, []);

  const ts = useMemo(() => tokens(query), [query]);

  const results = useMemo(() => {
    if (!index || ts.length === 0) return null;
    const lessons = index.lessons
      .map((l) => {
        const title = l.title.toLowerCase();
        const desc = l.description.toLowerCase();
        let score = 0;
        let best: { heading: string; text: string; hits: number } | null = null;
        for (const t of ts) {
          let found = false;
          if (title.includes(t)) {
            score += 20;
            found = true;
          }
          if (desc.includes(t)) {
            score += 6;
            found = true;
          }
          for (const [heading, text] of l.blocks) {
            const h = count(heading.toLowerCase(), t, 1);
            const c = count(text.toLowerCase(), t);
            if (h) {
              score += 8;
              found = true;
            }
            if (c) {
              score += c;
              found = true;
            }
          }
          if (!found) return null;                    // every word must appear somewhere in the lesson
        }
        for (const [heading, text] of l.blocks) {
          const lower = text.toLowerCase();
          const hits = ts.reduce((n, t) => n + count(lower, t, 3), 0);
          if (hits > 0 && (!best || hits > best.hits)) best = { heading, text, hits };
        }
        return { l, score, best };
      })
      .filter((r): r is { l: Lesson; score: number; best: { heading: string; text: string; hits: number } | null } => r !== null)
      .sort((a, b) => b.score - a.score)
      .slice(0, 30);

    const questions = index.questions
      .map((q) => {
        const title = q.question.toLowerCase();
        const body = q.text.toLowerCase();
        let score = 0;
        for (const t of ts) {
          const inTitle = title.includes(t);
          const c = count(body, t);
          if (!inTitle && !c) return null;
          score += (inTitle ? 15 : 0) + c;
        }
        return { q, score };
      })
      .filter((r): r is { q: Question; score: number } => r !== null)
      .sort((a, b) => b.score - a.score)
      .slice(0, 20);

    return { lessons, questions };
  }, [index, ts]);

  return (
    <div className="atlas-page">
      <div className="page-container narrow-container">
        <header className="page-heading">
          <h1>Search</h1>
          <p>Find lessons and interview questions. Every word you type must appear.</p>
        </header>

        <div className="surface-panel search-box">
          <label htmlFor="q" className="sr-only">
            Search lessons and questions
          </label>
          <input
            id="q"
            type="search"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="for example: hashmap, virtual threads, n+1"
            className="search-input"
          />
        </div>

        {failed && (
          <p className="quiet-meta" role="alert">
            The search index could not be loaded. If you are running locally, run <code>npm run search:index</code> and reload.
          </p>
        )}
        {!index && !failed && <p className="quiet-meta">Loading the index&hellip;</p>}
        {index && !results && <p className="quiet-meta">Type to search {index.lessons.length} lessons and {index.questions.length} questions.</p>}

        {results && (
          <div aria-live="polite">
            <p className="quiet-meta">
              {results.lessons.length} lessons and {results.questions.length} questions match.
            </p>

            {results.lessons.length > 0 && (
              <section aria-labelledby="res-lessons">
                <h2 className="section-title" id="res-lessons">Lessons</h2>
                <ul className="search-results">
                  {results.lessons.map(({ l, best }) => (
                    <li key={l.id} className="surface-panel search-result">
                      <Link href={`/topics/${l.topicId}/subtopics/${l.id}`}>
                        <strong>
                          <Highlight text={l.title} ts={ts} />
                        </strong>
                      </Link>
                      <span className="quiet-meta">
                        {l.topic} &middot; {l.level.toLowerCase()}
                        {best ? ` \u00b7 in "${best.heading}"` : ''}
                      </span>
                      <p>
                        <Highlight text={best ? snippet(best.text, ts) : l.description.slice(0, 160)} ts={ts} />
                      </p>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {results.questions.length > 0 && (
              <section aria-labelledby="res-questions">
                <h2 className="section-title" id="res-questions">Interview questions</h2>
                <ul className="search-results">
                  {results.questions.map(({ q }) => (
                    <li key={q.id} className="surface-panel search-result">
                      <Link href={`/interview/#q-${q.id}`}>
                        <strong>
                          <Highlight text={q.question} ts={ts} />
                        </strong>
                      </Link>
                      <span className="quiet-meta">
                        {q.category} &middot; {q.level.toLowerCase()}
                      </span>
                      <p>
                        <Highlight text={snippet(q.text, ts)} ts={ts} />
                      </p>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
