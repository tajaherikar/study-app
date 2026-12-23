'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { useCardStates } from '@/lib/flashcards';
import { buildQueue, type Rating } from '@/lib/srs';

interface Card {
  id: string;
  deck: string;
  front: string;
  back: string;
  level: string;
  link: string;
}

const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? '';
const ALL = '*';
const INTERVIEW = 'interview:';
const QUIZ = 'quiz:';

const ratings: { rating: Rating; label: string; key: string }[] = [
  { rating: 'again', label: 'Again', key: '1' },
  { rating: 'hard', label: 'Hard', key: '2' },
  { rating: 'good', label: 'Good', key: '3' },
  { rating: 'easy', label: 'Easy', key: '4' },
];

function inScope(card: Card, scope: string) {
  if (scope === ALL) return true;
  if (scope === INTERVIEW) return card.deck.startsWith('Interview: ');
  if (scope === QUIZ) return card.deck.startsWith('Quiz: ');
  return card.deck === scope;
}

function Markdown({ text }: { text: string }) {
  return (
    <div className="markdown-content">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={{ pre: ({ children }) => <pre className="code-block">{children}</pre> }}>
        {text}
      </ReactMarkdown>
    </div>
  );
}

export default function FlashcardsPage() {
  const [cards, setCards] = useState<Card[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [scope, setScope] = useState(INTERVIEW);
  const [session, setSession] = useState<{ ids: string[]; pos: number; total: number } | null>(null);
  const [revealed, setRevealed] = useState(false);
  const { states, rate, resetCards } = useCardStates();
  const [now, setNow] = useState(0);

  // The clock is read in a timer callback (not during render) and refreshed whenever a session starts or ends.
  const inSession = session !== null;
  useEffect(() => {
    const timer = window.setTimeout(() => setNow(Date.now()), 0);
    return () => window.clearTimeout(timer);
  }, [inSession]);

  useEffect(() => {
    fetch(`${basePath}/flashcards.json`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then(setCards)
      .catch(() => setFailed(true));
  }, []);

  const byId = useMemo(() => new Map((cards ?? []).map((c) => [c.id, c])), [cards]);
  const decks = useMemo(() => [...new Set((cards ?? []).map((c) => c.deck))].sort(), [cards]);
  const scoped = useMemo(() => (cards ?? []).filter((c) => inScope(c, scope)), [cards, scope]);
  const summary = useMemo(() => buildQueue(scoped, states, now), [scoped, states, now]);

  const current = session && session.pos < session.ids.length ? byId.get(session.ids[session.pos]) : undefined;

  function start() {
    const { queue } = buildQueue(scoped, states, Date.now());
    setSession({ ids: queue.map((c) => c.id), pos: 0, total: queue.length });
    setRevealed(false);
  }

  function answer(rating: Rating) {
    if (!session || !current) return;
    rate(current.id, rating);
    // "Again" puts the card at the end of this session as well.
    const ids = rating === 'again' ? [...session.ids, current.id] : session.ids;
    setSession({ ...session, ids, pos: session.pos + 1 });
    setRevealed(false);
  }

  useEffect(() => {
    if (!current) return;
    function onKey(e: KeyboardEvent) {
      if ((e.target as HTMLElement)?.tagName === 'SELECT') return;
      if (!revealed && (e.key === ' ' || e.key === 'Enter')) {
        e.preventDefault();
        setRevealed(true);
      } else if (revealed) {
        const hit = ratings.find((r) => r.key === e.key);
        if (hit) answer(hit.rating);
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <div className="atlas-page">
      <div className="page-container narrow-container">
        <header className="page-heading">
          <h1>Flashcards</h1>
          <p>
            Interview questions and lesson quiz questions, scheduled with spaced repetition: cards you know come back
            later, cards you miss come back soon. Saved in this browser.
          </p>
        </header>

        {failed && (
          <p className="quiet-meta" role="alert">
            The flashcards could not be loaded. If you are running locally, run <code>npm run search:index</code> and
            reload.
          </p>
        )}
        {!cards && !failed && <p className="quiet-meta">Loading the cards&hellip;</p>}

        {cards && !session && (
          <section className="surface-panel flash-setup">
            <label htmlFor="deck">Deck</label>
            <select id="deck" value={scope} onChange={(e) => setScope(e.target.value)} className="search-input">
              <option value={ALL}>Everything ({cards.length} cards)</option>
              <option value={INTERVIEW}>All interview questions</option>
              <option value={QUIZ}>All lesson quiz questions</option>
              <optgroup label="Interview decks">
                {decks.filter((d) => d.startsWith('Interview: ')).map((d) => (
                  <option key={d} value={d}>
                    {d.replace('Interview: ', '')}
                  </option>
                ))}
              </optgroup>
              <optgroup label="Lesson quizzes">
                {decks.filter((d) => d.startsWith('Quiz: ')).map((d) => (
                  <option key={d} value={d}>
                    {d.replace('Quiz: ', '')}
                  </option>
                ))}
              </optgroup>
            </select>

            <ul className="flash-stats">
              <li>
                <strong>{summary.due}</strong> due
              </li>
              <li>
                <strong>{summary.fresh}</strong> new
              </li>
              <li>
                <strong>{summary.scheduled}</strong> scheduled
              </li>
            </ul>

            <div className="resume-actions">
              <button
                type="button"
                className="atlas-button atlas-button-primary"
                onClick={start}
                disabled={summary.queue.length === 0}
              >
                {summary.queue.length === 0 ? 'Nothing to review right now' : `Study ${summary.queue.length} cards`}
              </button>
              <button
                type="button"
                className="atlas-button atlas-button-secondary"
                onClick={() => {
                  if (window.confirm('Forget your review history for this deck?')) resetCards(scoped.map((c) => c.id));
                }}
              >
                Reset this deck
              </button>
            </div>
            <p className="quiet-meta">Each session adds at most 10 new cards, so reviews do not pile up.</p>
          </section>
        )}

        {session && current && (
          <section className="surface-panel flash-card" aria-live="polite">
            <p className="quiet-meta">
              Card {Math.min(session.pos + 1, session.ids.length)} of {session.ids.length} &middot; {current.deck}
            </p>
            <div className="flash-front">
              <Markdown text={current.front} />
            </div>
            {!revealed ? (
              <button type="button" className="atlas-button atlas-button-primary" onClick={() => setRevealed(true)}>
                Show answer (space)
              </button>
            ) : (
              <>
                <div className="flash-back">
                  <Markdown text={current.back} />
                  <Link href={current.link} className="quiet-meta">
                    Open the source
                  </Link>
                </div>
                <div className="flash-rate" role="group" aria-label="How well did you know it?">
                  {ratings.map((r) => (
                    <button key={r.rating} type="button" className="atlas-button atlas-button-secondary" onClick={() => answer(r.rating)}>
                      {r.label} ({r.key})
                    </button>
                  ))}
                </div>
              </>
            )}
          </section>
        )}

        {session && !current && (
          <section className="surface-panel flash-setup">
            <h2>Session complete</h2>
            <p>You reviewed {session.total} cards. Missed cards return in 10 minutes, the rest on a growing schedule.</p>
            <button type="button" className="atlas-button atlas-button-primary" onClick={() => setSession(null)}>
              Back to decks
            </button>
          </section>
        )}
      </div>
    </div>
  );
}
