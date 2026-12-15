'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

interface Subtopic {
  id: string;
  title: string;
  difficulty: string;
  estimatedTime: number | null;
  order: number;
}

interface Topic {
  id: string;
  title: string;
  description: string;
  icon: string | null;
  color: string;
  subtopics: Subtopic[];
}

const difficultyClasses: Record<string, string> = {
  BEGINNER: 'difficulty-beginner',
  INTERMEDIATE: 'difficulty-intermediate',
  ADVANCED: 'difficulty-advanced',
  EXPERT: 'difficulty-expert',
};

export default function TopicsPage() {
  const [topics, setTopics] = useState<Topic[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchTopics() {
      try {
        const response = await fetch('/api/topics');
        if (!response.ok) throw new Error('Failed to fetch topics');
        const data = await response.json();
        setTopics(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An error occurred');
      } finally {
        setLoading(false);
      }
    }

    fetchTopics();
  }, []);

  if (loading) {
    return (
      <div className="atlas-page">
        <div className="loading-state" role="status" aria-live="polite">
          <span className="loading-mark" aria-hidden="true" />
          <span>Loading topics…</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="atlas-page">
        <div className="page-container narrow-container">
          <div className="empty-state error-state" role="alert">
            <h1>Topics couldn’t load</h1>
            <p>{error}</p>
            <Link href="/" className="atlas-button atlas-button-secondary">
              Back to Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="atlas-page">
      <div className="page-container">
        <header className="page-heading">
          <h1>Learning Topics</h1>
          <p>
            Browse available topics, then open a subtopic for lesson content,
            examples, and real-world analogies.
          </p>
        </header>

        {topics.length === 0 ? (
          <section className="empty-state" aria-labelledby="topics-empty-title">
            <h2 id="topics-empty-title">No topics available yet</h2>
            <p>
              The topic index is empty right now. Available topics will appear
              here when they have been added.
            </p>
            <Link href="/" className="atlas-button atlas-button-secondary">
              Back to Home
            </Link>
          </section>
        ) : (
          <div>
            {topics.map((topic) => (
              <article key={topic.id} className="surface-panel topic-card">
                <div className="topic-card-top">
                  <div>
                    <h2>{topic.title}</h2>
                    <p className="topic-card-description">{topic.description}</p>
                  </div>
                </div>

                <div className="topic-card-body">
                  <h3 className="topic-subheading">
                    <span>Subtopics</span>
                    <span>{topic.subtopics.length}</span>
                  </h3>
                  {topic.subtopics.length > 0 ? (
                    <div className="subtopic-grid">
                      {topic.subtopics.map((subtopic) => (
                        <Link
                          key={subtopic.id}
                          href={`/topics/${topic.id}/subtopics/${subtopic.id}`}
                          className="subtopic-link"
                        >
                          <strong>{subtopic.title}</strong>
                          <span className="subtopic-meta">
                            {subtopic.estimatedTime && (
                              <span className="quiet-meta">
                                {subtopic.estimatedTime} min
                              </span>
                            )}
                            <span
                              className={`difficulty ${
                                difficultyClasses[subtopic.difficulty] ?? ''
                              }`}
                            >
                              {subtopic.difficulty}
                            </span>
                          </span>
                        </Link>
                      ))}
                    </div>
                  ) : (
                    <p className="quiet-meta">No subtopics available yet.</p>
                  )}
                  <div className="topic-card-actions">
                    <Link
                      href={`/topics/${topic.id}`}
                      className="atlas-button atlas-button-primary"
                    >
                      View Topic Details
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
