'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import ReactMarkdown from 'react-markdown';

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

export default function InterviewQuestions({
  questions,
}: {
  questions: InterviewQuestion[];
}) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [level, setLevel] = useState('');
  const [frequency, setFrequency] = useState('');
  const [kind, setKind] = useState('');
  const categories = [...new Set(questions.map((question) => question.category))];

  // A link such as /interview/#q-<id> (from search) opens and scrolls to that question.
  useEffect(() => {
    const match = window.location.hash.match(/^#q-(.+)$/);
    if (!match || !questions.some((q) => q.id === match[1])) return;
    const id = match[1];
    const timer = window.setTimeout(() => {
      setExpandedId(id);
      window.setTimeout(() => document.getElementById(`q-${id}`)?.scrollIntoView({ block: 'start' }), 50);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [questions]);

  const filteredQuestions = questions.filter(
    (question) =>
      (!selectedCategory || question.category === selectedCategory) &&
      (!level || question.difficulty === level) &&
      (!frequency || question.frequency === frequency) &&
      (!kind || question.kind === kind)
  );
  const hasTags = questions.some((question) => question.frequency || question.kind);

  return (
    <div className="atlas-page">
      <div className="page-container narrow-container">
        <header className="page-heading">
          <h1>Interview Questions &amp; Answers</h1>
          <p>
            Browse by category, then open a question to review its answer, tips,
            and follow-up questions.
          </p>
        </header>

        {categories.length > 0 && (
          <section className="surface-panel interview-filter" aria-labelledby="filter-title">
            <h2 id="filter-title">Filter by Category</h2>
            <div className="filter-actions" role="group" aria-label="Question category">
              <button
                type="button"
                onClick={() => setSelectedCategory(null)}
                className="filter-button"
                aria-pressed={selectedCategory === null}
              >
                All ({questions.length})
              </button>
              {categories.map((category) => {
                const count = questions.filter(
                  (question) => question.category === category
                ).length;
                return (
                  <button
                    type="button"
                    key={category}
                    onClick={() => setSelectedCategory(category)}
                    className="filter-button"
                    aria-pressed={selectedCategory === category}
                  >
                    {category} ({count})
                  </button>
                );
              })}
            </div>
            {hasTags && (
              <div className="filter-actions" role="group" aria-label="Refine questions">
                <select aria-label="Level" value={level} onChange={(e) => setLevel(e.target.value)} className="filter-button">
                  <option value="">Any level</option>
                  <option value="BEGINNER">Beginner</option>
                  <option value="INTERMEDIATE">Intermediate</option>
                  <option value="ADVANCED">Advanced</option>
                  <option value="EXPERT">Expert</option>
                </select>
                <select aria-label="How often asked" value={frequency} onChange={(e) => setFrequency(e.target.value)} className="filter-button">
                  <option value="">Any frequency</option>
                  {Object.entries(frequencyLabels).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
                <select aria-label="Kind of question" value={kind} onChange={(e) => setKind(e.target.value)} className="filter-button">
                  <option value="">Any kind</option>
                  {Object.entries(kindLabels).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </div>
            )}
          </section>
        )}

        {filteredQuestions.length === 0 ? (
          <section className="empty-state" aria-labelledby="questions-empty-title">
            <h2 id="questions-empty-title">
              {questions.length === 0
                ? 'No interview questions available yet'
                : 'No questions match these filters'}
            </h2>
            <p>
              {questions.length === 0
                ? 'Questions will appear here when they are available.'
                : 'Change or clear the filters to see more questions.'}
            </p>
          </section>
        ) : (
          <div className="question-list">
            {filteredQuestions.map((question, index) => {
              const isExpanded = expandedId === question.id;
              const answerId = `answer-${question.id}`;
              return (
                <article key={question.id} id={`q-${question.id}`} className="surface-panel question-card">
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedId(isExpanded ? null : question.id)
                    }
                    className="question-trigger"
                    aria-expanded={isExpanded}
                    aria-controls={answerId}
                  >
                    <span className="question-main">
                      <span className="question-title">
                        <span className="question-number" aria-hidden="true">
                          {String(index + 1).padStart(2, '0')}
                        </span>
                        <span>
                          <span className="sr-only">Question: </span>
                          <span className="question-text">{question.question}</span>
                        </span>
                      </span>
                      <span className="question-tags">
                        <span
                          className={`difficulty-tag ${
                            difficultyClasses[question.difficulty] ?? ''
                          }`}
                        >
                          {question.difficulty}
                        </span>
                        <span className="category-tag">{question.category}</span>
                        {question.frequency && (
                          <span className="category-tag">
                            {frequencyLabels[question.frequency] ?? question.frequency}
                          </span>
                        )}
                        {question.kind && (
                          <span className="category-tag">
                            {kindLabels[question.kind] ?? question.kind}
                          </span>
                        )}
                      </span>
                    </span>
                    <span className="question-chevron" aria-hidden="true">
                      <svg
                        width="16"
                        height="16"
                        fill="none"
                        viewBox="0 0 16 16"
                      >
                        <path
                          d="M3 8h10"
                          stroke="currentColor"
                          strokeLinecap="round"
                          strokeWidth="1.5"
                        />
                        {!isExpanded && (
                          <path
                            d="M8 3v10"
                            stroke="currentColor"
                            strokeLinecap="round"
                            strokeWidth="1.5"
                          />
                        )}
                      </svg>
                    </span>
                  </button>

                  <div
                    className="answer-panel"
                    id={answerId}
                    hidden={!isExpanded}
                  >
                      <section>
                        <h3>Answer</h3>
                        <div className="markdown-content">
                          <ReactMarkdown
                            components={{
                              h1: ({ children }) => <h1>{children}</h1>,
                              h2: ({ children }) => <h2>{children}</h2>,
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
                            {question.answer}
                          </ReactMarkdown>
                        </div>
                      </section>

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
                  </div>
                </article>
              );
            })}
          </div>
        )}

        <section className="interview-stats" aria-label="Question counts by difficulty">
          {(['BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'EXPERT'] as const).map((difficulty) => (
            <div className="stat-row" key={difficulty}>
              <strong>
                {
                  questions.filter((question) => question.difficulty === difficulty)
                    .length
                }
              </strong>
              <span>
                {difficulty.charAt(0) + difficulty.slice(1).toLowerCase()} Questions
              </span>
            </div>
          ))}
        </section>
      </div>
    </div>
  );
}
