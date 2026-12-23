'use client';

import Link from 'next/link';
import { useProgress } from '@/lib/progress';

export interface StageLesson {
  id: string;
  number: number;
  title: string;
  description: string;
  difficulty: string;
  minutes: number;
}

export interface Stage {
  title: string;
  goal: string;
  lessons: StageLesson[];
}

function LessonRow({
  topicId,
  lesson,
  done,
  isNext,
}: {
  topicId: string;
  lesson: StageLesson;
  done: boolean;
  isNext: boolean;
}) {
  return (
    <li>
      <Link
        href={`/topics/${topicId}/subtopics/${lesson.id}`}
        className={`stage-lesson${isNext ? ' stage-lesson-next' : ''}`}
      >
        <span className={`stage-check${done ? ' stage-check-done' : ''}`} aria-hidden="true">
          {done ? '\u2713' : ''}
        </span>
        <span>
          <strong>
            {lesson.number}. {lesson.title}
          </strong>
          <span className="sr-only">{done ? ' (completed)' : ''}</span>
        </span>
        <span className="quiet-meta">
          {lesson.difficulty.toLowerCase()}
          {lesson.minutes ? ` \u00b7 ${lesson.minutes} min` : ''}
        </span>
      </Link>
    </li>
  );
}

/** Lessons grouped in collapsible stages (or one flat list when `stages` has a single unnamed stage). */
export default function StageList({
  topicId,
  stages,
  flat = false,
}: {
  topicId: string;
  stages: Stage[];
  flat?: boolean;
}) {
  const { state } = useProgress();
  const all = stages.flatMap((s) => s.lessons);
  const next = all.find((l) => !state.completed[l.id]);
  const firstOpenStage = stages.findIndex((s) => s.lessons.some((l) => !state.completed[l.id]));

  if (flat) {
    return (
      <ul className="stage-lessons surface-panel stage-flat">
        {all.map((l) => (
          <LessonRow key={l.id} topicId={topicId} lesson={l} done={Boolean(state.completed[l.id])} isNext={next?.id === l.id} />
        ))}
      </ul>
    );
  }

  return (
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
                {stage.lessons.map((l) => (
                  <LessonRow
                    key={l.id}
                    topicId={topicId}
                    lesson={l}
                    done={Boolean(state.completed[l.id])}
                    isNext={next?.id === l.id}
                  />
                ))}
              </ul>
            </details>
          </li>
        );
      })}
    </ol>
  );
}
