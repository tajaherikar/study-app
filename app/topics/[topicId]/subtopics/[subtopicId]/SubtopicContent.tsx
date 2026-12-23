'use client';

import { LessonHighlighter, LessonNotesPanel } from '@/components/Annotations';
import { CompleteButton } from '@/components/ProgressWidgets';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';

interface CodeExample {
  id: string;
  title: string | null;
  code: string;
  language: string;
  output: string | null;
  explanation: string | null;
}

interface ContentBlock {
  id: string;
  type: string;
  title: string;
  content: string;
  order: number;
  codeExamples: CodeExample[];
}

interface SubtopicData {
  id: string;
  title: string;
  description: string | null;
  difficulty: string;
  estimatedTime: number | null;
  contentBlocks: ContentBlock[];
}

interface NavItem {
  id: string;
  title: string;
  order: number;
}

interface Props {
  subtopic: SubtopicData;
  prev: NavItem | null;
  next: NavItem | null;
  topicId: string;
}

const typeLabels: Record<string, string> = {
  DEFINITION: 'Definition',
  EXPLANATION: 'Explanation',
  EXAMPLE: 'Example',
  REAL_LIFE_ANALOGY: 'Real-Life Analogy',
  KEY_POINTS: 'Key Points',
  MISTAKES: 'Common Mistakes',
  UNDER_THE_HOOD: 'Under the Hood',
  BEST_PRACTICES: 'Best Practices',
  PRACTICE: 'Practice',
  QUIZ: 'Quick Quiz',
  INTERVIEW: 'Interview Corner',
};

// Lesson sources can hide hints and answers with
//   :::hint Title        (also :::solution, :::answer)
//   ...markdown...
//   :::
type Segment =
  | { kind: 'text'; text: string }
  | { kind: 'reveal'; label: string; text: string };

function splitReveals(content: string): Segment[] {
  const segments: Segment[] = [];
  let text: string[] = [];
  let reveal: { label: string; lines: string[] } | null = null;
  let inFence = false;
  const flush = () => {
    if (text.join('').trim()) segments.push({ kind: 'text', text: text.join('\n') });
    text = [];
  };
  for (const line of content.split('\n')) {
    if (line.startsWith('```')) inFence = !inFence;
    const open: RegExpMatchArray | null =
      !inFence && !reveal ? line.match(/^:::(hint|solution|answer)\s*(.*)$/) : null;
    if (open) {
      flush();
      const kind: string = open[1][0].toUpperCase() + open[1].slice(1);
      reveal = { label: open[2] ? `${kind}: ${open[2]}` : kind, lines: [] };
    } else if (reveal && !inFence && line.trim() === ':::') {
      segments.push({ kind: 'reveal', label: reveal.label, text: reveal.lines.join('\n') });
      reveal = null;
    } else if (reveal) {
      reveal.lines.push(line);
    } else {
      text.push(line);
    }
  }
  if (reveal) text.push(...reveal.lines);
  flush();
  return segments;
}

const markdownComponents: Components = {
  pre: ({ children }) => <pre className="code-block">{children}</pre>,
  a: ({ href, children }) =>
    href?.startsWith('/') ? (
      <Link href={href}>{children}</Link>
    ) : (
      <a href={href} target="_blank" rel="noreferrer">
        {children}
      </a>
    ),
};

function LessonMarkdown({ content }: { content: string }) {
  return (
    <>
      {splitReveals(content).map((segment, i) =>
        segment.kind === 'text' ? (
          <ReactMarkdown key={i} remarkPlugins={[remarkGfm]} components={markdownComponents}>
            {segment.text}
          </ReactMarkdown>
        ) : (
          <details key={i} className="reveal">
            <summary>{segment.label}</summary>
            <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
              {segment.text}
            </ReactMarkdown>
          </details>
        )
      )}
    </>
  );
}

// Sections people come back to after reading: they start closed (opened by the matching filter or the contents list).
const COLLAPSED_TYPES = new Set(['PRACTICE', 'QUIZ', 'INTERVIEW']);

function Contents({
  blocks,
  activeId,
  onJump,
}: {
  blocks: ContentBlock[];
  activeId: string | null;
  onJump: (id: string) => void;
}) {
  return (
    <ol className="toc-list">
      {blocks.map((b, i) => (
        <li key={b.id}>
          <a
            href={`#block-${b.id}`}
            className="toc-link"
            aria-current={activeId === b.id ? 'location' : undefined}
            onClick={() => onJump(b.id)}
          >
            <span className="toc-number" aria-hidden="true">
              {String(i + 1).padStart(2, '0')}
            </span>
            <span>{b.title}</span>
          </a>
        </li>
      ))}
    </ol>
  );
}

const difficultyClasses: Record<string, string> = {
  BEGINNER: 'difficulty-beginner',
  INTERMEDIATE: 'difficulty-intermediate',
  ADVANCED: 'difficulty-advanced',
  EXPERT: 'difficulty-expert',
};

export default function SubtopicContent({
  subtopic,
  prev,
  next,
  topicId,
}: Props) {
  const [activeTab, setActiveTab] = useState('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copyFailed, setCopyFailed] = useState(false);
  const copyTimerRef = useRef<number | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [showTop, setShowTop] = useState(false);

  useEffect(
    () => () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    },
    []
  );

  const typeSet = [...new Set(subtopic.contentBlocks.map((block) => block.type))];
  const displayed =
    activeTab === 'all'
      ? subtopic.contentBlocks
      : subtopic.contentBlocks.filter((block) => block.type === activeTab);

  // Highlight the section being read in the contents list.
  const displayedKey = displayed.map((b) => b.id).join(',');
  useEffect(() => {
    const els = displayedKey
      .split(',')
      .map((id) => document.getElementById(`block-${id}`))
      .filter((el): el is HTMLElement => el !== null);
    if (els.length === 0) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const hit = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (hit) setActiveId(hit.target.id.replace('block-', ''));
      },
      { rootMargin: '-15% 0px -70% 0px' }
    );
    els.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [displayedKey]);

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 1400);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  function jumpTo(id: string) {
    const el = document.getElementById(`block-${id}`);
    if (el instanceof HTMLDetailsElement) el.open = true;
    setActiveId(id);
  }

  async function copyCode(id: string, code: string) {
    let ok = true;
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      ok = false;
    }
    setCopyFailed(!ok);
    setCopiedId(id);
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => {
      setCopiedId(null);
      setCopyFailed(false);
    }, 2000);
  }

  return (
    <div className="lesson-layout">
      {displayed.length > 1 && (
        <aside className="lesson-toc" aria-label="On this page">
          <details className="toc-mobile">
            <summary>On this page ({displayed.length})</summary>
            <Contents blocks={displayed} activeId={activeId} onJump={jumpTo} />
          </details>
          <nav className="toc-desktop" aria-label="On this page">
            <h2>On this page</h2>
            <Contents blocks={displayed} activeId={activeId} onJump={jumpTo} />
          </nav>
        </aside>
      )}
      <div className="lesson-main">
      <div className="sr-only" role="status" aria-live="polite">
        {copiedId ? (copyFailed ? 'Could not copy code' : 'Code copied') : ''}
      </div>
      <header className="surface-panel lesson-head">
        <h1>{subtopic.title}</h1>
        {subtopic.description && <p>{subtopic.description}</p>}
        <div className="lesson-meta">
          <span
            className={`difficulty ${
              difficultyClasses[subtopic.difficulty] ?? ''
            }`}
          >
            {subtopic.difficulty}
          </span>
          {subtopic.estimatedTime && (
            <span className="quiet-meta">{subtopic.estimatedTime} min</span>
          )}
        </div>
      </header>

      {typeSet.length > 1 && (
        <div className="surface-panel filter-bar" role="group" aria-label="Filter lesson content">
          <button
            type="button"
            onClick={() => setActiveTab('all')}
            className="filter-button"
            aria-pressed={activeTab === 'all'}
          >
            All ({subtopic.contentBlocks.length})
          </button>
          {typeSet.map((type) => {
            const count = subtopic.contentBlocks.filter(
              (block) => block.type === type
            ).length;
            return (
              <button
                type="button"
                key={type}
                onClick={() => setActiveTab(type)}
                className="filter-button"
                aria-pressed={activeTab === type}
              >
                {typeLabels[type] ?? type} ({count})
              </button>
            );
          })}
        </div>
      )}

      <div>
        {displayed.map((block, index) => {
          const label = typeLabels[block.type] ?? block.type;
          const collapsible = COLLAPSED_TYPES.has(block.type);
          const heading = (
            <>
              <span className="route-number" aria-hidden="true">
                {String(index + 1).padStart(2, '0')}
              </span>
              <div>
                <h2>{block.title}</h2>
                <p>{label}</p>
              </div>
            </>
          );
          const inner = (
            <div className="content-block-body">
                <div className="markdown-content" data-block-id={block.id}>
                  <LessonMarkdown content={block.content} />
                </div>

                {block.codeExamples.length > 0 && (
                  <section className="example-list" aria-label="Code examples">
                    {block.codeExamples.map((example) => (
                      <article key={example.id} className="example-card">
                        <header className="example-head">
                          <div>
                            {example.title && (
                              <p className="example-title">{example.title}</p>
                            )}
                            <p className="example-language">{example.language}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => copyCode(example.id, example.code)}
                            className="example-copy"
                          >
                            {copiedId === example.id
                              ? copyFailed
                                ? 'Copy failed'
                                : 'Copied'
                              : 'Copy code'}
                          </button>
                        </header>
                        <pre className="code-block">
                          <code>{example.code}</code>
                        </pre>
                        {example.explanation && (
                          <div className="example-note">
                            <strong>Explanation: </strong>
                            {example.explanation}
                          </div>
                        )}
                        {example.output && (
                          <div className="example-output">
                            <p>Output</p>
                            <pre>{example.output}</pre>
                          </div>
                        )}
                      </article>
                    ))}
                  </section>
                )}
            </div>
          );
          return collapsible ? (
            <details
              key={block.id}
              id={`block-${block.id}`}
              className="surface-panel content-block block-collapsible"
              open={activeTab === block.type || undefined}
            >
              <summary className="content-block-head">{heading}</summary>
              {inner}
            </details>
          ) : (
            <article key={block.id} id={`block-${block.id}`} className="surface-panel content-block">
              <header className="content-block-head">{heading}</header>
              {inner}
            </article>
          );
        })}
      </div>

      <LessonNotesPanel subtopicId={subtopic.id} topicId={topicId} title={subtopic.title} />
      <LessonHighlighter
        subtopicId={subtopic.id}
        topicId={topicId}
        title={subtopic.title}
        renderKey={displayed.map((b) => b.id).join(',')}
      />

      <div className="lesson-complete">
        <CompleteButton topicId={topicId} subtopicId={subtopic.id} title={subtopic.title} />
      </div>

      <nav className="lesson-nav" aria-label="Lesson navigation">
        {prev ? (
          <Link
            href={`/topics/${topicId}/subtopics/${prev.id}`}
            className="lesson-nav-link"
          >
            <span>
              <span>Previous</span>
              <strong>{prev.title}</strong>
            </span>
            <svg aria-hidden="true" width="16" height="16" fill="none" viewBox="0 0 16 16">
              <path
                d="M13 8H4m4 4L4 8l4-4"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.5"
              />
            </svg>
          </Link>
        ) : (
          <span />
        )}
        {next ? (
          <Link
            href={`/topics/${topicId}/subtopics/${next.id}`}
            className="lesson-nav-link"
          >
            <span>
              <span>Next</span>
              <strong>{next.title}</strong>
            </span>
            <svg aria-hidden="true" width="16" height="16" fill="none" viewBox="0 0 16 16">
              <path
                d="M3 8h9m-4-4 4 4-4 4"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.5"
              />
            </svg>
          </Link>
        ) : (
          <Link href="/interview" className="lesson-nav-link">
            <span>
              <span>Continue with</span>
              <strong>Interview Q&amp;A</strong>
            </span>
            <svg aria-hidden="true" width="16" height="16" fill="none" viewBox="0 0 16 16">
              <path
                d="M3 8h9m-4-4 4 4-4 4"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.5"
              />
            </svg>
          </Link>
        )}
      </nav>
      </div>
      {showTop && (
        <button
          type="button"
          className="back-to-top"
          onClick={() => window.scrollTo({ top: 0 })}
        >
          Back to top
        </button>
      )}
    </div>
  );
}
