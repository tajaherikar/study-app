'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import ReactMarkdown from 'react-markdown';
import { LANGUAGES } from '@/lib/languages';

export interface InterviewQuestion {
  id: string;
  question: string;
  answer: string;
  difficulty: string;
  category: string;
  followUps: string | null;
  tips: string | null;
  frequency: string | null;
  kind: string | null;
  lessonPath: string | null;
  lessonTitle: string | null;
  order: number;
  language: string;
}

const frequencyLabels: Record<string, string> = {
  RARE: 'Rare',
  COMMON: 'Common',
  VERY_COMMON: 'Very common',
};

const kindLabels: Record<string, string> = {
  CONCEPT: 'Concept',
  CODING: 'Coding',
  DESIGN: 'Design',
  BEHAVIOURAL: 'Behavioural',
  TRICK: 'Tricky',
};

const difficultyClasses: Record<string, string> = {
  BEGINNER: 'difficulty-beginner',
  INTERMEDIATE: 'difficulty-intermediate',
  ADVANCED: 'difficulty-advanced',
  EXPERT: 'difficulty-expert',
};

function AnswerMarkdown({ text }: { text: string }) {
  return (
    <div className="markdown-content">
      <ReactMarkdown
        components={{
          pre: ({ children }) => <pre className="code-block">{children}</pre>,
        }}
      >
        {text}
      </ReactMarkdown>
    </div>
  );
}

function Extras({ question }: { question: InterviewQuestion }) {
  return (
    <>
      {question.lessonPath && (
        <section className="interview-note">
          <h3>Learn it</h3>
          <p>
            <Link href={question.lessonPath}>{question.lessonTitle ?? 'Open the lesson'}</Link>
          </p>
        </section>
      )}
      {question.tips && (
        <section className="interview-note">
          <h3>Interview Tips</h3>
          <p>{question.tips}</p>
        </section>
      )}
      {question.followUps && (
        <section className="interview-note">
          <h3>Follow-up Questions</h3>
          <p>{question.followUps}</p>
        </section>
      )}
    </>
  );
}

const PAGE_SIZE = 15;

function shuffled<T>(items: T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function Practice({
  deck,
  onExit,
}: {
  deck: InterviewQuestion[];
  onExit: () => void;
}) {
  const [order, setOrder] = useState(deck);
  const [pos, setPos] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [knew, setKnew] = useState<Record<string, boolean>>({});
  const q = order[pos];
  const knewCount = Object.values(knew).filter(Boolean).length;
  const missed = order.filter((x) => knew[x.id] === false);

  const answer = (ok: boolean) => {
    setKnew({ ...knew, [q.id]: ok });
    setPos(pos + 1);
    setRevealed(false);
  };
  const restart = (items: InterviewQuestion[]) => {
    setOrder(shuffled(items));
    setPos(0);
    setRevealed(false);
    setKnew({});
  };

  if (!q) {
    return (
      <section className="surface-panel practice-card" aria-live="polite">
        <h2>
          {knewCount} of {order.length} answered well
        </h2>
        <p className="quiet-meta">
          {missed.length > 0 ? `${missed.length} to go over again.` : 'Nothing missed. Try a harder level.'}
        </p>
        <div className="practice-actions">
          {missed.length > 0 && (
            <button type="button" className="atlas-button atlas-button-primary" onClick={() => restart(missed)}>
              Practise the {missed.length} missed
            </button>
          )}
          <button type="button" className="atlas-button atlas-button-secondary" onClick={() => restart(deck)}>
            Start again
          </button>
          <button type="button" className="atlas-button atlas-button-secondary" onClick={onExit}>
            Back to the list
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="surface-panel practice-card" aria-label="Practice question">
      <div className="practice-top">
        <span className="quiet-meta">
          Question {pos + 1} of {order.length} &middot; {knewCount} answered well
        </span>
        <button type="button" className="practice-exit" onClick={onExit}>
          Exit practice
        </button>
      </div>
      <div
        className="progress-track"
        role="progressbar"
        aria-label="Practice progress"
        aria-valuemin={0}
        aria-valuemax={order.length}
        aria-valuenow={pos}
      >
        <div className="progress-fill" style={{ width: `${(pos / order.length) * 100}%` }} />
      </div>
      <p className="practice-tags">
        <span className={`difficulty-tag ${difficultyClasses[q.difficulty] ?? ''}`}>{q.difficulty}</span>
        <span className="category-tag">{q.category}</span>
      </p>
      <h2 className="practice-question">{q.question}</h2>
      {!revealed ? (
        <div className="practice-actions">
          <button type="button" className="atlas-button atlas-button-primary" onClick={() => setRevealed(true)}>
            Show the answer
          </button>
          <span className="quiet-meta">Say your answer out loud first.</span>
        </div>
      ) : (
        <>
          <div className="answer-panel practice-answer">
            <section>
              <h3>Answer</h3>
              <AnswerMarkdown text={q.answer} />
            </section>
            <Extras question={q} />
          </div>
          <div className="practice-actions">
            <button type="button" className="atlas-button atlas-button-primary" onClick={() => answer(true)}>
              I knew it
            </button>
            <button type="button" className="atlas-button atlas-button-secondary" onClick={() => answer(false)}>
              I missed it
            </button>
          </div>
        </>
      )}
    </section>
  );
}

export default function InterviewQuestions({
  questions: allQuestions,
}: {
  questions: InterviewQuestion[];
}) {
  const [language, setLanguage] = useState('java');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [level, setLevel] = useState('');
  const [frequency, setFrequency] = useState('');
  const [kind, setKind] = useState('');
  const [page, setPage] = useState(0);
  const [practising, setPractising] = useState(false);
  const [deckKey, setDeckKey] = useState(0);
  const listTop = useRef<HTMLDivElement>(null);

  const questions = allQuestions.filter((q) => q.language === language);
  const current = LANGUAGES.find((l) => l.key === language) ?? LANGUAGES[0];
  const categories = [...new Set(questions.map((question) => question.category))];

  const filteredQuestions = questions.filter(
    (question) =>
      (!selectedCategory || question.category === selectedCategory) &&
      (!level || question.difficulty === level) &&
      (!frequency || question.frequency === frequency) &&
      (!kind || question.kind === kind)
  );
  const hasTags = questions.some((question) => question.frequency || question.kind);
  const pageCount = Math.max(1, Math.ceil(filteredQuestions.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount - 1);
  const start = safePage * PAGE_SIZE;
  const visible = filteredQuestions.slice(start, start + PAGE_SIZE);

  // Any change to what is shown goes back to the first page and collapses open answers.
  const refine = (apply: () => void) => {
    apply();
    setPage(0);
    setExpandedId(null);
    setPractising(false);
  };

  const chooseLanguage = (key: string) => {
    refine(() => {
      setLanguage(key);
      setSelectedCategory(null);
      setLevel('');
      setFrequency('');
      setKind('');
    });
    window.history.replaceState(null, '', `#${key}`);
    try {
      window.localStorage.setItem('studyhub-language', key);
    } catch {}
  };

  const goToPage = (n: number) => {
    setPage(n);
    setExpandedId(null);
    window.setTimeout(() => listTop.current?.scrollIntoView({ block: 'start' }), 0);
  };

  const onTabKey = (e: React.KeyboardEvent, i: number) => {
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = LANGUAGES[(i + step + LANGUAGES.length) % LANGUAGES.length];
    chooseLanguage(next.key);
    document.getElementById(`itab-${next.key}`)?.focus();
  };

  // Start on the language in the URL (#javascript), a question link (#q-<id>, from search) or the last choice.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const hash = window.location.hash.slice(1);
      const match = hash.match(/^q-(.+)$/);
      const target = match ? allQuestions.find((q) => q.id === match[1]) : undefined;
      let saved: string | null = null;
      try {
        saved = window.localStorage.getItem('studyhub-language');
      } catch {}
      const key = target?.language ?? [hash, saved].find((k) => LANGUAGES.some((l) => l.key === k));
      if (key) setLanguage(key);
      if (target) {
        const index = allQuestions.filter((q) => q.language === target.language).indexOf(target);
        setPage(Math.floor(index / PAGE_SIZE));
        setExpandedId(target.id);
        window.setTimeout(() => document.getElementById(`q-${target.id}`)?.scrollIntoView({ block: 'start' }), 50);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [allQuestions]);

  const countFor = (category: string) => questions.filter((q) => q.category === category).length;

  return (
    <div className="atlas-page">
      <div className="page-container">
        <header className="page-heading">
          <h1>Interview Questions &amp; Answers</h1>
          <p>
            Pick your language, narrow it to a category, then read the answers or practise them one at a time.
          </p>
        </header>

        <div className="lang-tabs" role="tablist" aria-label="Language">
          {LANGUAGES.map((l, i) => {
            const count = allQuestions.filter((q) => q.language === l.key).length;
            return (
              <button
                key={l.key}
                id={`itab-${l.key}`}
                type="button"
                role="tab"
                aria-selected={language === l.key}
                aria-controls="interview-panel"
                tabIndex={language === l.key ? 0 : -1}
                className={`lang-tab language-${l.accent}`}
                onClick={() => chooseLanguage(l.key)}
                onKeyDown={(e) => onTabKey(e, i)}
              >
                <span className="lang-tab-name">{l.name}</span>
                <span className="lang-tab-count">{count} questions</span>
              </button>
            );
          })}
        </div>

        <div
          id="interview-panel"
          role="tabpanel"
          aria-labelledby={`itab-${language}`}
          className={`interview-layout language-${current.accent}`}
        >
          <aside className="interview-side" aria-label={`${current.name} filters`}>
            <h2 className="interview-side-title">{current.name} categories</h2>

            <label className="interview-cat-select">
              <span className="sr-only">Category</span>
              <select
                value={selectedCategory ?? ''}
                onChange={(e) => refine(() => setSelectedCategory(e.target.value || null))}
                className="filter-button"
              >
                <option value="">All categories ({questions.length})</option>
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c} ({countFor(c)})
                  </option>
                ))}
              </select>
            </label>

            <ul className="interview-cats" aria-label="Category">
              <li>
                <button
                  type="button"
                  className="interview-cat"
                  aria-pressed={selectedCategory === null}
                  onClick={() => refine(() => setSelectedCategory(null))}
                >
                  <span>All categories</span>
                  <span className="quiet-meta">{questions.length}</span>
                </button>
              </li>
              {categories.map((c) => (
                <li key={c}>
                  <button
                    type="button"
                    className="interview-cat"
                    aria-pressed={selectedCategory === c}
                    onClick={() => refine(() => setSelectedCategory(c))}
                  >
                    <span>{c}</span>
                    <span className="quiet-meta">{countFor(c)}</span>
                  </button>
                </li>
              ))}
            </ul>

            {hasTags && (
              <div className="interview-refine" role="group" aria-label="Refine questions">
                <select aria-label="Level" value={level} onChange={(e) => refine(() => setLevel(e.target.value))} className="filter-button">
                  <option value="">Any level</option>
                  <option value="BEGINNER">Beginner</option>
                  <option value="INTERMEDIATE">Intermediate</option>
                  <option value="ADVANCED">Advanced</option>
                  <option value="EXPERT">Expert</option>
                </select>
                <select aria-label="How often asked" value={frequency} onChange={(e) => refine(() => setFrequency(e.target.value))} className="filter-button">
                  <option value="">Any frequency</option>
                  {Object.entries(frequencyLabels).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
                <select aria-label="Kind of question" value={kind} onChange={(e) => refine(() => setKind(e.target.value))} className="filter-button">
                  <option value="">Any kind</option>
                  {Object.entries(kindLabels).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </div>
            )}
          </aside>

          <div className="interview-main" ref={listTop}>
            {questions.length > 0 && questions.length < 10 && (
              <p className="interview-sample-note">
                {current.name} has a short sample of {questions.length} questions so far. The full question bank is for Java.
              </p>
            )}

            <div className="interview-toolbar">
              <p className="quiet-meta" aria-live="polite">
                {filteredQuestions.length === 0
                  ? 'No questions'
                  : practising
                    ? `${filteredQuestions.length} questions in this practice set`
                    : `${start + 1}\u2013${start + visible.length} of ${filteredQuestions.length} questions`}
              </p>
              {filteredQuestions.length > 0 && !practising && (
                <button
                  type="button"
                  className="atlas-button atlas-button-primary interview-practise"
                  onClick={() => {
                    setDeckKey(deckKey + 1);
                    setPractising(true);
                  }}
                >
                  Practise these {filteredQuestions.length}
                </button>
              )}
            </div>

            {practising ? (
              <Practice
                key={`${deckKey}-${language}-${selectedCategory}-${level}-${frequency}-${kind}`}
                deck={shuffled(filteredQuestions)}
                onExit={() => setPractising(false)}
              />
            ) : filteredQuestions.length === 0 ? (
              <section className="empty-state" aria-labelledby="questions-empty-title">
                <h2 id="questions-empty-title">
                  {questions.length === 0 ? 'No interview questions available yet' : 'No questions match these filters'}
                </h2>
                <p>
                  {questions.length === 0
                    ? 'Questions will appear here when they are available.'
                    : 'Change or clear the filters to see more questions.'}
                </p>
              </section>
            ) : (
              <>
                <div className="question-list">
                  {visible.map((question, index) => {
                    const isExpanded = expandedId === question.id;
                    const answerId = `answer-${question.id}`;
                    return (
                      <article key={question.id} id={`q-${question.id}`} className="surface-panel question-card">
                        <button
                          type="button"
                          onClick={() => setExpandedId(isExpanded ? null : question.id)}
                          className="question-trigger"
                          aria-expanded={isExpanded}
                          aria-controls={answerId}
                        >
                          <span className="question-main">
                            <span className="question-title">
                              <span className="question-number" aria-hidden="true">
                                {String(start + index + 1).padStart(2, '0')}
                              </span>
                              <span>
                                <span className="sr-only">Question: </span>
                                <span className="question-text">{question.question}</span>
                              </span>
                            </span>
                            <span className="question-tags">
                              <span className={`difficulty-tag ${difficultyClasses[question.difficulty] ?? ''}`}>
                                {question.difficulty}
                              </span>
                              <span className="category-tag">{question.category}</span>
                              {question.frequency && (
                                <span className="category-tag">
                                  {frequencyLabels[question.frequency] ?? question.frequency}
                                </span>
                              )}
                              {question.kind && (
                                <span className="category-tag">{kindLabels[question.kind] ?? question.kind}</span>
                              )}
                            </span>
                          </span>
                          <span className="question-chevron" aria-hidden="true">
                            <svg width="16" height="16" fill="none" viewBox="0 0 16 16">
                              <path d="M3 8h10" stroke="currentColor" strokeLinecap="round" strokeWidth="1.5" />
                              {!isExpanded && (
                                <path d="M8 3v10" stroke="currentColor" strokeLinecap="round" strokeWidth="1.5" />
                              )}
                            </svg>
                          </span>
                        </button>

                        <div className="answer-panel" id={answerId} hidden={!isExpanded}>
                          <section>
                            <h3>Answer</h3>
                            <AnswerMarkdown text={question.answer} />
                          </section>
                          <Extras question={question} />
                        </div>
                      </article>
                    );
                  })}
                </div>

                {pageCount > 1 && (
                  <nav className="interview-pager" aria-label="Question pages">
                    <button
                      type="button"
                      className="atlas-button atlas-button-secondary"
                      disabled={safePage === 0}
                      onClick={() => goToPage(safePage - 1)}
                    >
                      Previous
                    </button>
                    <span className="quiet-meta">
                      Page {safePage + 1} of {pageCount}
                    </span>
                    <button
                      type="button"
                      className="atlas-button atlas-button-secondary"
                      disabled={safePage >= pageCount - 1}
                      onClick={() => goToPage(safePage + 1)}
                    >
                      Next
                    </button>
                  </nav>
                )}
              </>
            )}

            <section className="interview-stats" aria-label={`${current.name} question counts by difficulty`}>
              {(['BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'EXPERT'] as const).map((difficulty) => (
                <div className="stat-row" key={difficulty}>
                  <strong>{questions.filter((question) => question.difficulty === difficulty).length}</strong>
                  <span>{difficulty.charAt(0) + difficulty.slice(1).toLowerCase()} Questions</span>
                </div>
              ))}
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
