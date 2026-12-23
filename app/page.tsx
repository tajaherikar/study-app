import Link from 'next/link';
import { ResumeCard } from '@/components/ProgressWidgets';

const routeStops = [
  {
    title: 'Browse a topic',
    detail: 'Choose from the available learning topics',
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

export default function Home() {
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
                Browse Topics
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

        <section className="home-sections" aria-label="StudyHub activities">
          <div className="home-section">
            <h2>Study a topic</h2>
            <Link href="/roadmap" className="index-row">
              <strong>Java Roadmap</strong>
              <span>One path from zero to interview-ready, with your progress</span>
            </Link>
            <Link href="/topics" className="index-row">
              <strong>Browse Topics</strong>
              <span>Lessons, examples, and analogies</span>
            </Link>
            <Link href="/topics" className="index-row">
              <strong>Choose a subtopic</strong>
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
