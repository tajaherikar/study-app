'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import ReactMarkdown from 'react-markdown';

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
};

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
    <>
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
          return (
            <article key={block.id} className="surface-panel content-block">
              <header className="content-block-head">
                <span className="route-number" aria-hidden="true">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <div>
                  <h2>{block.title}</h2>
                  <p>{label}</p>
                </div>
              </header>

              <div className="content-block-body">
                <div className="markdown-content">
                  <ReactMarkdown
                    components={{
                      h1: ({ children }) => <h1>{children}</h1>,
                      h2: ({ children }) => <h2>{children}</h2>,
                      h3: ({ children }) => <h3>{children}</h3>,
                      p: ({ children }) => <p>{children}</p>,
                      ul: ({ children }) => <ul>{children}</ul>,
                      li: ({ children }) => <li>{children}</li>,
                      strong: ({ children }) => <strong>{children}</strong>,
                      code: ({ children, className }) => (
                        <code className={className}>{children}</code>
                      ),
                      pre: ({ children }) => (
                        <pre className="code-block">{children}</pre>
                      ),
                      blockquote: ({ children }) => (
                        <blockquote>{children}</blockquote>
                      ),
                    }}
                  >
                    {block.content}
                  </ReactMarkdown>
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
            </article>
          );
        })}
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
    </>
  );
}
