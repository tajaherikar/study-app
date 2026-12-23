import Link from 'next/link';
import { ResumeCard } from '@/components/ProgressWidgets';
import LanguagePicker, { type LanguageSummary } from '@/components/LanguagePicker';
import { prisma } from '@/lib/prisma';

const routeStops = [
  {
    title: 'Pick a language',
    detail: 'Choose from the available languages',
  },
  {
    title: 'Study a lesson',
    detail: 'Read explanations, definitions, examples, and analogies',
  },
  {
    title: 'Try the code',
    detail: 'Practice JavaScript, Java, C, and C++ in the playground',
  },
  {
    title: 'Prepare for interviews',
    detail: 'Review questions, answers, tips, and follow-ups',
  },
];

const LEVEL_ORDER = ['BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'EXPERT'];

async function loadLanguages() {
  const topics = await prisma.topic.findMany({
    include: { subtopics: { select: { estimatedTime: true, difficulty: true } } },
  });
  const summary = (title: string): LanguageSummary | null => {
    const t = topics.find((x) => x.title === title);
    if (!t || t.subtopics.length === 0) return null;
    const ranks = t.subtopics.map((s) => LEVEL_ORDER.indexOf(s.difficulty));
    const low = LEVEL_ORDER[Math.min(...ranks)].toLowerCase();
    const high = LEVEL_ORDER[Math.max(...ranks)].toLowerCase();
    return {
      topicId: t.id,
      lessons: t.subtopics.length,
      minutes: t.subtopics.reduce((n, s) => n + (s.estimatedTime ?? 0), 0),
      levels: low === high ? `${low[0].toUpperCase()}${low.slice(1)} level` : `${low[0].toUpperCase()}${low.slice(1)} to ${high}`,
      description: t.description,
    };
  };
  // Questions of the Java interview bank (the four older sample questions are filed under the topic names).
  const javaQuestions = await prisma.interviewQuestion.count({
    where: { category: { notIn: topics.map((t) => t.title) } },
  });
  return {
    java: summary('Java Fundamentals'),
    javascript: summary('JavaScript Fundamentals'),
    c: summary('C Fundamentals'),
    cpp: summary('C++ Fundamentals'),
    javaQuestions,
  };
}

export default async function Home() {
  const languages = await loadLanguages();
  return (
    <div className="atlas-page">
      <div className="page-container">
        <ResumeCard />
        <section className="home-hero" aria-labelledby="home-title">
          <div className="home-copy">
            <h1 id="home-title">
              A clear route through <span className="keep-together">full-stack</span>{' '}
              development
            </h1>
            <p>
              Study development concepts, practice across programming
              languages, and prepare with interview questions and answers.
            </p>
            <div className="home-actions">
              <Link href="/topics" className="atlas-button atlas-button-primary">
                Choose a language
              </Link>
              <Link
                href="/interview"
                className="atlas-button atlas-button-secondary"
              >
                Interview Q&amp;A
              </Link>
            </div>
          </div>

          <section className="route-sheet" aria-labelledby="route-title">
            <div className="route-sheet-heading">
              <h2 id="route-title">A study route</h2>
              <p>One way to move from concepts to practice</p>
            </div>
            <ol className="route-list">
              {routeStops.map((stop) => (
                <li className="route-stop" key={stop.title}>
                  <span className="route-stop-marker" aria-hidden="true" />
                  <strong>{stop.title}</strong>
                  <small>{stop.detail}</small>
                </li>
              ))}
            </ol>
          </section>
        </section>

        <LanguagePicker {...languages} />

        <section className="home-sections" aria-label="StudyHub activities">
          <div className="home-section">
            <h2>Study a language</h2>
            <Link href="/roadmap" className="index-row">
              <strong>Java Roadmap</strong>
              <span>One path from zero to interview-ready, with your progress</span>
            </Link>
            <Link href="/topics" className="index-row">
              <strong>Browse Languages</strong>
              <span>Lessons, examples, and analogies</span>
            </Link>
            <Link href="/topics" className="index-row">
              <strong>Choose a lesson</strong>
              <span>Find a lesson to open</span>
            </Link>
          </div>

          <div className="home-section">
            <h2>Practice what you learn</h2>
            <Link href="/interview" className="index-row">
              <strong>Interview Q&amp;A</strong>
              <span>Filter questions and expand answers</span>
            </Link>
            <Link href="/playground" className="index-row">
              <strong>Code Playground</strong>
              <span>Run JavaScript, Java, C, or C++ in the browser</span>
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
