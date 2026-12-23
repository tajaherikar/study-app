'use client';

import { useEffect, useState, type ReactNode } from 'react';

export interface LanguageTab {
  key: string;
  name: string;
  accent: string;
  lessons: number;
  panel: ReactNode;
}

export default function LanguageTabs({ tabs }: { tabs: LanguageTab[] }) {
  const [active, setActive] = useState(tabs[0]?.key ?? '');

  // Honour #javascript, #c ... in the URL (read in a timer callback, not synchronously in the effect).
  useEffect(() => {
    const id = window.setTimeout(() => {
      const hash = window.location.hash.slice(1);
      if (tabs.some((t) => t.key === hash)) setActive(hash);
    }, 0);
    return () => window.clearTimeout(id);
  }, [tabs]);

  const choose = (key: string) => {
    setActive(key);
    window.history.replaceState(null, '', `#${key}`);
  };

  const onKey = (e: React.KeyboardEvent, i: number) => {
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = tabs[(i + step + tabs.length) % tabs.length];
    choose(next.key);
    document.getElementById(`tab-${next.key}`)?.focus();
  };

  return (
    <div>
      <div className="lang-tabs" role="tablist" aria-label="Language">
        {tabs.map((t, i) => (
          <button
            key={t.key}
            id={`tab-${t.key}`}
            type="button"
            role="tab"
            aria-selected={active === t.key}
            aria-controls={`panel-${t.key}`}
            tabIndex={active === t.key ? 0 : -1}
            className={`lang-tab language-${t.accent}`}
            onClick={() => choose(t.key)}
            onKeyDown={(e) => onKey(e, i)}
          >
            <span className="lang-tab-name">{t.name}</span>
            <span className="lang-tab-count">{t.lessons} lessons</span>
          </button>
        ))}
      </div>
      {tabs.map((t) => (
        <div
          key={t.key}
          id={`panel-${t.key}`}
          role="tabpanel"
          aria-labelledby={`tab-${t.key}`}
          hidden={active !== t.key}
          className={`lang-panel language-${t.accent}`}
        >
          {t.panel}
        </div>
      ))}
    </div>
  );
}
