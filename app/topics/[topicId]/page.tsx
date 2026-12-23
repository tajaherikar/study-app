import { prisma } from '@/lib/prisma';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { DoneMark, ProgressBar } from '@/components/ProgressWidgets';

const difficultyClasses: Record<string, string> = {
  BEGINNER: 'difficulty-beginner',
  INTERMEDIATE: 'difficulty-intermediate',
  ADVANCED: 'difficulty-advanced',
  EXPERT: 'difficulty-expert',
};

export const dynamicParams = false;

export async function generateStaticParams() {
  const topics = await prisma.topic.findMany({ select: { id: true } });
  return topics.map((topic) => ({ topicId: topic.id }));
}

export default async function TopicDetailPage({
  params,
}: {
  params: Promise<{ topicId: string }>;
}) {
  const { topicId } = await params;

  const topic = await prisma.topic.findUnique({
    where: { id: topicId },
    include: {
      subtopics: {
        orderBy: { order: 'asc' },
        include: {
          contentBlocks: {
            select: { id: true, type: true },
          },
        },
      },
    },
  });

  if (!topic) return notFound();

  return (
    <div className="atlas-page">
      <div className="page-container narrow-container">
        <nav className="breadcrumb" aria-label="Breadcrumb">
          <Link href="/topics">
            Languages
          </Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{topic.title}</span>
        </nav>

        <header className="surface-panel topic-detail-head">
          <div className="topic-detail-title">
            <div>
              <h1>{topic.title}</h1>
              <p>{topic.description}</p>
              <div className="topic-facts">
                <span>{topic.subtopics.length} subtopics</span>
                <span>
                  {topic.subtopics.reduce(
                    (total, subtopic) => total + subtopic.contentBlocks.length,
                    0
                  )}{' '}
                  content blocks
                </span>
              </div>
              <ProgressBar subtopicIds={topic.subtopics.map((s) => s.id)} />
            </div>
          </div>
        </header>

        <section aria-labelledby="subtopics-title">
          <h2 className="section-title" id="subtopics-title">Subtopics</h2>
          {topic.subtopics.length === 0 ? (
            <div className="empty-state">
              <h2>No subtopics available yet</h2>
              <p>Subtopics for this topic will appear here when available.</p>
            </div>
          ) : (
            <div className="detail-subtopics">
          {topic.subtopics.map((subtopic, index) => {
            const contentTypes = [
              ...new Set(subtopic.contentBlocks.map((b) => b.type)),
            ];
            return (
              <Link
                key={subtopic.id}
                href={`/topics/${topic.id}/subtopics/${subtopic.id}`}
                className="surface-panel detail-subtopic"
              >
                <span className="route-number" aria-hidden="true">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <span>
                  <span className="detail-subtopic-title">
                    <DoneMark subtopicId={subtopic.id} />
                    {subtopic.title}
                  </span>
                  {subtopic.description && (
                    <span className="detail-subtopic-description">
                      {subtopic.description}
                    </span>
                  )}
                  {contentTypes.length > 0 && (
                    <span className="content-types">
                      {contentTypes.map((type) => (
                        <span className="content-type" key={type}>
                          {type.replace(/_/g, ' ')}
                        </span>
                      ))}
                    </span>
                  )}
                </span>
                <span className="subtopic-meta">
                  <span className={`difficulty ${difficultyClasses[subtopic.difficulty] ?? ''}`}>
                    {subtopic.difficulty}
                  </span>
                  {subtopic.estimatedTime && (
                    <span className="quiet-meta">{subtopic.estimatedTime} min</span>
                  )}
                </span>
                <svg
                  className="route-arrow"
                  aria-hidden="true"
                  width="16"
                  height="16"
                  fill="none"
                  viewBox="0 0 16 16"
                >
                  <path
                    d="M3 8h9m-4-4 4 4-4 4"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.5"
                  />
                </svg>
              </Link>
            );
          })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
