'use client';

import Link from 'next/link';
import { useNotes } from '@/lib/notes';

export default function NotesPage() {
  const { state, removeHighlight, setNote, clearAll } = useNotes();
  const lessons = Object.entries(state).sort((a, b) => a[1].title.localeCompare(b[1].title));

  return (
    <div className="atlas-page">
      <div className="page-container narrow-container">
        <header className="page-heading">
          <h1>My notes and highlights</h1>
          <p>Everything you marked or wrote in lessons, gathered in one place. Saved in this browser only.</p>
        </header>

        {lessons.length === 0 ? (
          <section className="empty-state">
            <h2>Nothing here yet</h2>
            <p>Open a lesson, select some text and press Highlight, or write a note at the bottom of the lesson.</p>
            <Link href="/roadmap" className="atlas-button atlas-button-secondary">
              Open the roadmap
            </Link>
          </section>
        ) : (
          <>
            <div className="resume-actions" style={{ marginBottom: 16 }}>
              <button
                type="button"
                className="atlas-button atlas-button-secondary"
                onClick={() => {
                  const text = lessons
                    .map(([, l]) => `# ${l.title}\n\n${l.note ? `${l.note}\n\n` : ''}${l.highlights.map((h) => `> ${h.quote}`).join('\n\n')}`)
                    .join('\n\n---\n\n');
                  navigator.clipboard?.writeText(text);
                }}
              >
                Copy everything as text
              </button>
              <button
                type="button"
                className="atlas-button atlas-button-secondary"
                onClick={() => {
                  if (window.confirm('Delete all notes and highlights on this device?')) clearAll();
                }}
              >
                Delete all
              </button>
            </div>
            <ul className="search-results">
              {lessons.map(([id, l]) => (
                <li key={id} className="surface-panel search-result">
                  <Link href={`/topics/${l.topicId}/subtopics/${id}`}>
                    <strong>{l.title}</strong>
                  </Link>
                  {l.note && (
                    <>
                      <p className="notes-text">{l.note}</p>
                      <button type="button" className="example-copy" onClick={() => setNote(id, { topicId: l.topicId, title: l.title }, '')}>
                        Delete note
                      </button>
                    </>
                  )}
                  {l.highlights.length > 0 && (
                    <ul className="highlight-list">
                      {l.highlights.map((h) => (
                        <li key={h.id}>
                          <q>{h.quote}</q>
                          <button type="button" className="example-copy" onClick={() => removeHighlight(id, { topicId: l.topicId, title: l.title }, h.id)}>
                            Remove
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}
