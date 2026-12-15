'use client';

import { useEffect, useState } from 'react';
import ReactMarkdown from 'react-markdown';

interface InterviewQuestion {
  id: string;
  question: string;
  answer: string;
  difficulty: string;
  category: string;
  followUps: string | null;
  tips: string | null;
  order: number;
}

const difficultyClasses: Record<string, string> = {
  BEGINNER: 'difficulty-beginner',
  INTERMEDIATE: 'difficulty-intermediate',
  ADVANCED: 'difficulty-advanced',
  EXPERT: 'difficulty-expert',
};

export default function InterviewPage() {
  const [questions, setQuestions] = useState<InterviewQuestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [categories, setCategories] = useState<string[]>([]);

  useEffect(() => {
    async function fetchQuestions() {
      try {
        const response = await fetch('/api/interview');
        if (!response.ok) throw new Error('Failed to fetch interview questions');
        const data = await response.json();
        setQuestions(data);
        setCategories([
          ...new Set(data.map((question: InterviewQuestion) => question.category)),
        ] as string[]);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An error occurred');
      } finally {
        setLoading(false);
      }
    }

    fetchQuestions();
  }, []);

  const filteredQuestions = selectedCategory
    ? questions.filter((question) => question.category === selectedCategory)
    : questions;

  if (loading) {
    return (
      <div className="atlas-page">
        <div className="loading-state" role="status" aria-live="polite">
          <span className="loading-mark" aria-hidden="true" />
          <span>Loading interview questions…</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="atlas-page">
        <div className="page-container narrow-container">
          <div className="empty-state error-state" role="alert">
            <h1>Interview questions couldn’t load</h1>
            <p>{error}</p>
          </div>
        </div>
      </div>
    );
  }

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
          </section>
        )}

        {filteredQuestions.length === 0 ? (
          <section className="empty-state" aria-labelledby="questions-empty-title">
            <h2 id="questions-empty-title">
              {questions.length === 0
                ? 'No interview questions available yet'
                : 'No questions found for this category'}
            </h2>
            <p>
              {questions.length === 0
                ? 'Questions will appear here when they are available.'
                : 'Choose another category or select All to see every question.'}
            </p>
          </section>
        ) : (
          <div className="question-list">
            {filteredQuestions.map((question, index) => {
              const isExpanded = expandedId === question.id;
              const answerId = `answer-${question.id}`;
              return (
                <article key={question.id} className="surface-panel question-card">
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
