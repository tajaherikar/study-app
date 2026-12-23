import { prisma } from '@/lib/prisma';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import SubtopicContent from './SubtopicContent';

export const dynamicParams = false;

export async function generateStaticParams() {
  const subtopics = await prisma.subtopic.findMany({
    select: { id: true, topicId: true },
  });
  return subtopics.map((subtopic) => ({
    topicId: subtopic.topicId,
    subtopicId: subtopic.id,
  }));
}

export default async function SubtopicPage({
  params,
}: {
  params: Promise<{ topicId: string; subtopicId: string }>;
}) {
  const { topicId, subtopicId } = await params;

  const subtopic = await prisma.subtopic.findUnique({
    where: { id: subtopicId },
    include: {
      topic: { select: { id: true, title: true } },
      contentBlocks: {
        orderBy: { order: 'asc' },
        include: {
          codeExamples: { orderBy: { order: 'asc' } },
        },
      },
    },
  });

  if (!subtopic || subtopic.topicId !== topicId) return notFound();

  const siblings = await prisma.subtopic.findMany({
    where: { topicId },
    orderBy: { order: 'asc' },
    select: { id: true, title: true, order: true },
  });

  const currentIdx = siblings.findIndex((s) => s.id === subtopicId);
  const prev = currentIdx > 0 ? siblings[currentIdx - 1] : null;
  const next = currentIdx < siblings.length - 1 ? siblings[currentIdx + 1] : null;

  return (
    <div className="atlas-page">
      <div className="page-container lesson-container">
        <nav className="breadcrumb" aria-label="Breadcrumb">
          <Link href="/topics">Languages</Link>
          <span aria-hidden="true">/</span>
          <Link href={`/topics/${topicId}`}>
            {subtopic.topic.title}
          </Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{subtopic.title}</span>
        </nav>

        <SubtopicContent subtopic={subtopic} prev={prev} next={next} topicId={topicId} />
      </div>
    </div>
  );
}
