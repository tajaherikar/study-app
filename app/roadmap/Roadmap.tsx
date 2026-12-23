'use client';

import Link from 'next/link';
import { useProgress } from '@/lib/progress';

export interface Stage {
  title: string;
  goal: string;
  lessons: {
    id: string;
    number: number;
    title: string;
    description: string;
    difficulty: string;
    minutes: number;
  }[];
}

export default function Roadmap({ topicId, stages }: { topicId: string; stages: Stage[] }) {
  const { state } = useProgress();
  const all = stages.flatMap((s) => s.lessons);
  const doneCount = all.filter((l) => state.completed[l.id]).length;
  const next = all.find((l) => !state.completed[l.id]);
  const remainingMinutes = all.filter((l) => !state.completed[l.id]).reduce((n, l) => n + l.minutes, 0);
  const firstOpenStage = stages.findIndex((s) => s.lessons.some((l) => !state.completed[l.id]));

  const href = (id: string) => `/topics/${topicId}/subtopics/${id}`;

  return (
    <div className="atlas-page">
      <div className="page-container narrow-container">
        <header className="page-heading">
          <h1>Java Roadmap</h1>
          <p>
            One path from zero to interview-ready, in {stages.length} stages. Your progress is saved in this browser.
          </p>
        </header>

        <section className="surface-panel roadmap-summary" aria-label="Your progress">
          <div>
            <strong>
              {doneCount} of {all.length}
            </strong>{' '}
            lessons complete
            {remainingMinutes > 0 && (
              <span className="quiet-meta"> &middot; about {Math.round(remainingMinutes / 60)} hours left</span>
            )}
            <div
              className="progress-track"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={all.length}
              aria-valuenow={doneCount}
              aria-label="Roadmap progress"
            >
              <div className="progress-fill" style={{ width: `${all.length ? (doneCount / all.length) * 100 : 0}%` }} />
            </div>
          </div>
          {next ? (
            <Link href={href(next.id)} className="atlas-button atlas-button-primary">
              {doneCount === 0 ? 'Start' : 'Next'}: {next.title}
            </Link>
          ) : (
            <Link href="/interview" className="atlas-button atlas-button-primary">
              All done: drill the interview questions
            </Link>
          )}
        </section>

        <ol className="roadmap-stages">
          {stages.map((stage, i) => {
            const done = stage.lessons.filter((l) => state.completed[l.id]).length;
            const finished = done === stage.lessons.length;
            return (
              <li key={stage.title} className="roadmap-stage">
                <details open={i === firstOpenStage || undefined} className="surface-panel">
                  <summary>
                    <span className={`stage-badge${finished ? ' stage-badge-done' : ''}`} aria-hidden="true">
                      {finished ? '\u2713' : i + 1}
                    </span>
                    <span className="stage-head">
                      <strong>{stage.title}</strong>
                      <span className="quiet-meta">{stage.goal}</span>
                    </span>
                    <span className="quiet-meta stage-count">
                      {done}/{stage.lessons.length}
                    </span>
                  </summary>
                  <ul className="stage-lessons">
                    {stage.lessons.map((l) => {
                      const isDone = Boolean(state.completed[l.id]);
                      return (
                        <li key={l.id}>
                          <Link href={href(l.id)} className={`stage-lesson${next?.id === l.id ? ' stage-lesson-next' : ''}`}>
                            <span className={`stage-check${isDone ? ' stage-check-done' : ''}`} aria-hidden="true">
                              {isDone ? '\u2713' : ''}
                            </span>
                            <span>
                              <strong>
                                {l.number}. {l.title}
                              </strong>
                              <span className="sr-only">{isDone ? ' (completed)' : ''}</span>
                            </span>
                            <span className="quiet-meta">
                              {l.difficulty.toLowerCase()}
                              {l.minutes ? ` \u00b7 ${l.minutes} min` : ''}
                            </span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </details>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
