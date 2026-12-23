import { prisma } from '@/lib/prisma';
import Roadmap from './Roadmap';
import type { Stage } from '@/components/StageList';
import { JAVA_STAGES as STAGES } from '@/lib/java-stages';

export default async function RoadmapPage() {
  const topic = await prisma.topic.findUnique({
    where: { title: 'Java Fundamentals' },
    include: {
      subtopics: {
        orderBy: { order: 'asc' },
        select: { id: true, title: true, description: true, difficulty: true, estimatedTime: true, order: true },
      },
    },
  });

  const stages: Stage[] = STAGES.map((s) => {
    const lessons = (topic?.subtopics ?? [])
      .filter((l) => l.order >= s.from && l.order <= s.to)
      .map((l) => ({
        id: l.id,
        number: l.order,
        title: l.title,
        description: l.description ?? '',
        difficulty: l.difficulty,
        minutes: l.estimatedTime ?? 0,
      }));
    return { title: s.title, goal: s.goal, lessons };
  }).filter((s) => s.lessons.length > 0);

  return <Roadmap topicId={topic?.id ?? ''} stages={stages} />;
}
