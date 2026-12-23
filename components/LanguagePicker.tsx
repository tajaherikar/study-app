import Link from 'next/link';

export interface LanguageSummary {
  topicId: string;
  lessons: number;
  minutes: number;
  levels: string; // e.g. "Beginner to advanced"
  description: string;
}

interface Props {
  java: LanguageSummary | null;
  javascript: LanguageSummary | null;
  c: LanguageSummary | null;
  cpp: LanguageSummary | null;
  javaQuestions: number;
}

function hours(minutes: number) {
  const h = minutes / 60;
  return h >= 10 ? `about ${Math.round(h)} hours` : `about ${Math.round(h * 2) / 2} hours`;
}

function Arrow() {
  return (
    <svg className="language-arrow" aria-hidden="true" width="16" height="16" fill="none" viewBox="0 0 16 16">
      <path d="M3 8h9m-4-4 4 4-4 4" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
    </svg>
  );
}

function Starter({
  id,
  name,
  summary,
  accent,
}: {
  id: string;
  name: string;
  summary: LanguageSummary | null;
  accent: string;
}) {
  if (!summary) return null;
  return (
    <li className={`language-card language-${accent}`}>
      <h3 className="language-mark" id={id}>
        <Link href={`/topics/${summary.topicId}`} className="language-link">
          {name}
        </Link>
      </h3>
      <div className="language-body">
        <p>{summary.description}</p>
        <p className="language-facts">
          Starter &middot; {summary.lessons} lessons &middot; {hours(summary.minutes)}
          <br />
          {summary.levels}
        </p>
        <span className="language-go">
          Start {name} <Arrow />
        </span>
      </div>
    </li>
  );
}

export default function LanguagePicker({ java, javascript, c, cpp, javaQuestions }: Props) {
  return (
    <section className="language-picker" id="languages" aria-labelledby="languages-title">
      <header className="language-head">
        <h2 id="languages-title">Pick a language to study</h2>
        <p>Java is the complete path. JavaScript, C and C++ are short starters.</p>
      </header>

      {java && (
        <article className="language-card language-feature language-java" aria-labelledby="lang-java">
          <h3 className="language-mark" id="lang-java">
            Java
          </h3>
          <div className="language-body">
            <p>{java.description}</p>
            <p className="language-facts">
              Full course &middot; {java.lessons} lessons &middot; {hours(java.minutes)} &middot; {java.levels}
              {javaQuestions > 0 ? ` \u00b7 ${javaQuestions} interview questions` : ''}
            </p>
            <div className="language-actions">
              <Link href="/roadmap" className="atlas-button atlas-button-primary">
                Start the Java roadmap
              </Link>
              <Link href={`/topics/${java.topicId}`} className="atlas-button atlas-button-secondary">
                Browse all lessons
              </Link>
              <Link href="/interview" className="atlas-button atlas-button-secondary">
                Interview Q&amp;A
              </Link>
            </div>
          </div>
        </article>
      )}

      <ul className="language-starters" aria-label="Starter courses">
        <Starter id="lang-js" name="JavaScript" summary={javascript} accent="js" />
        <Starter id="lang-c" name="C" summary={c} accent="c" />
        <Starter id="lang-cpp" name="C++" summary={cpp} accent="cpp" />
      </ul>
    </section>
  );
}
