import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { DoneMark, ProgressBar } from '@/components/ProgressWidgets';

const difficultyClasses: Record<string, string> = {
  BEGINNER: 'difficulty-beginner',
  INTERMEDIATE: 'difficulty-intermediate',
  ADVANCED: 'difficulty-advanced',
  EXPERT: 'difficulty-expert',
};

export default async function TopicsPage() {
  const topics = await prisma.topic.findMany({
    orderBy: { order: 'asc' },
    include: {
      subtopics: {
        select: {
          id: true,
          title: true,
          difficulty: true,
          estimatedTime: true,
          order: true,
        },
        orderBy: { order: 'asc' },
      },
    },
  });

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
                    <ProgressBar subtopicIds={topic.subtopics.map((s) => s.id)} />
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
                          <strong>
                            <DoneMark subtopicId={subtopic.id} />
                            {subtopic.title}
                          </strong>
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
