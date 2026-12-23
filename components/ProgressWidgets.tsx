'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { useProgress } from '@/lib/progress';

/** Button on a lesson page: mark done / undo, and remember the lesson as the last one visited. */
export function CompleteButton({
  topicId,
  subtopicId,
  title,
}: {
  topicId: string;
  subtopicId: string;
  title: string;
}) {
  const { state, setCompleted, visit } = useProgress();
  const done = Boolean(state.completed[subtopicId]);

  useEffect(() => {
    visit(topicId, subtopicId, title);
  }, [visit, topicId, subtopicId, title]);

  return (
    <button
      type="button"
      className={`atlas-button ${done ? 'atlas-button-secondary' : 'atlas-button-primary'}`}
      aria-pressed={done}
      onClick={() => setCompleted(subtopicId, !done)}
    >
      {done ? '\u2713 Completed (click to undo)' : 'Mark as complete'}
    </button>
  );
}

/** "3 of 69 lessons complete" with a bar. */
export function ProgressBar({ subtopicIds, label = 'lessons' }: { subtopicIds: string[]; label?: string }) {
  const { state } = useProgress();
  const total = subtopicIds.length;
  const done = subtopicIds.filter((id) => state.completed[id]).length;
  const percent = total === 0 ? 0 : Math.round((done / total) * 100);
  return (
    <div className="progress-block">
      <div className="progress-text">
        <strong>{done}</strong> of {total} {label} complete <span className="quiet-meta">({percent}%)</span>
      </div>
      <div
        className="progress-track"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={done}
        aria-label={`${done} of ${total} ${label} complete`}
      >
        <div className="progress-fill" style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}

/** A small check mark in lists. */
export function DoneMark({ subtopicId }: { subtopicId: string }) {
  const { state } = useProgress();
  if (!state.completed[subtopicId]) return null;
  return (
    <span className="done-mark" title="Completed">
      <span aria-hidden="true">{'\u2713'}</span>
      <span className="sr-only">Completed</span>
    </span>
  );
}

/** Home page: jump back to the last lesson, or start from the beginning. */
export function ResumeCard() {
  const { state, reset } = useProgress();
  const doneCount = Object.keys(state.completed).length;
  if (!state.last && doneCount === 0) return null;
  return (
    <section className="surface-panel resume-card" aria-label="Your progress">
      <div>
        <h2>Welcome back</h2>
        <p className="quiet-meta">
          {doneCount} {doneCount === 1 ? 'lesson' : 'lessons'} completed on this device.
        </p>
      </div>
      <div className="resume-actions">
        {state.last && (
          <Link
            href={`/topics/${state.last.topicId}/subtopics/${state.last.subtopicId}`}
            className="atlas-button atlas-button-primary"
          >
            Continue: {state.last.title}
          </Link>
        )}
        <button
          type="button"
          className="atlas-button atlas-button-secondary"
          onClick={() => {
            if (window.confirm('Erase your progress on this device?')) reset();
          }}
        >
          Reset progress
        </button>
      </div>
    </section>
  );
}
