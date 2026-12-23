'use client';

import Link from 'next/link';
import { useProgress } from '@/lib/progress';
import StageList, { type Stage } from '@/components/StageList';

export default function Roadmap({ topicId, stages }: { topicId: string; stages: Stage[] }) {
  const { state } = useProgress();
  const all = stages.flatMap((s) => s.lessons);
  const doneCount = all.filter((l) => state.completed[l.id]).length;
  const next = all.find((l) => !state.completed[l.id]);
  const remainingMinutes = all.filter((l) => !state.completed[l.id]).reduce((n, l) => n + l.minutes, 0);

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

        <StageList topicId={topicId} stages={stages} />
      </div>
    </div>
  );
}
