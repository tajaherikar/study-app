import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { ProgressBar } from '@/components/ProgressWidgets';
import LanguageTabs, { type LanguageTab } from '@/components/LanguageTabs';
import StageList, { type Stage } from '@/components/StageList';
import { LANGUAGES } from '@/lib/languages';
import { JAVA_STAGES } from '@/lib/java-stages';

export const metadata = { title: 'Languages' };

const RANK = ['BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'EXPERT'];
const cap = (s: string) => s.charAt(0) + s.slice(1).toLowerCase();

export default async function LanguagesPage() {
  const topics = await prisma.topic.findMany({
    include: {
      subtopics: {
        select: { id: true, title: true, description: true, difficulty: true, estimatedTime: true, order: true },
        orderBy: { order: 'asc' },
      },
    },
  });

  const tabs: LanguageTab[] = LANGUAGES.flatMap((lang) => {
    const topic = topics.find((t) => t.title === lang.title);
    if (!topic || topic.subtopics.length === 0) return [];

    const lessons = topic.subtopics.map((l, i) => ({
      id: l.id,
      number: l.order || i + 1,
      title: l.title,
      description: l.description ?? '',
      difficulty: l.difficulty,
      minutes: l.estimatedTime ?? 0,
    }));
    const ranks = lessons.map((l) => RANK.indexOf(l.difficulty));
    const lo = cap(RANK[Math.min(...ranks)]);
    const hi = cap(RANK[Math.max(...ranks)]);
    const minutes = lessons.reduce((n, l) => n + l.minutes, 0);
    const isJava = lang.key === 'java';

    const stages: Stage[] = isJava
      ? JAVA_STAGES.map((s) => ({
          title: s.title,
          goal: s.goal,
          lessons: lessons.filter((l) => l.number >= s.from && l.number <= s.to),
        })).filter((s) => s.lessons.length > 0)
      : [{ title: lang.name, goal: '', lessons }];

    const panel = (
      <>
        <header className="lang-panel-head">
          <h2 className="language-mark">{lang.name}</h2>
          <div className="lang-panel-intro">
            <p>{topic.description}</p>
            <p className="language-facts">
              {isJava ? 'Full course' : 'Starter'} &middot; {lessons.length} lessons &middot; about{' '}
              {Math.round(minutes / 60)} hours &middot; {lo === hi ? lo : `${lo} to ${hi.toLowerCase()}`}
            </p>
            <ProgressBar subtopicIds={lessons.map((l) => l.id)} />
            <div className="language-actions">
              {isJava && (
                <Link href="/roadmap" className="atlas-button atlas-button-primary">
                  Follow the roadmap
                </Link>
              )}
              <Link
                href={`/topics/${topic.id}`}
                className={`atlas-button ${isJava ? 'atlas-button-secondary' : 'atlas-button-primary'}`}
              >
                About {lang.name}
              </Link>
            </div>
          </div>
        </header>
        <StageList topicId={topic.id} stages={stages} flat={!isJava} />
      </>
    );

    return [{ key: lang.key, name: lang.name, accent: lang.accent, lessons: lessons.length, panel }];
  });

  return (
    <div className="atlas-page">
      <div className="page-container">
        <header className="page-heading">
          <h1>Languages</h1>
          <p>Choose a language, then open any lesson. Java is the complete path; the others are short starters.</p>
        </header>

        {tabs.length === 0 ? (
          <section className="empty-state" aria-labelledby="topics-empty-title">
            <h2 id="topics-empty-title">No languages available yet</h2>
            <p>Courses will appear here when they have been added.</p>
            <Link href="/" className="atlas-button atlas-button-secondary">
              Back to Home
            </Link>
          </section>
        ) : (
          <LanguageTabs tabs={tabs} />
        )}
      </div>
    </div>
  );
}
