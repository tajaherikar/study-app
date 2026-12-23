// StudyHub logo: a stack of three layers with a learning path and a goal marker.
// One source for the mark; the text of the wordmark is HTML so it uses the site font.

export function LogoMark({ className, dark = false }: { className?: string; dark?: boolean }) {
  const top = dark ? '#E0E7FF' : '#4338CA';
  const middle = dark ? '#818CF8' : '#6366F1';
  const base = dark ? '#4B5280' : '#A5B4FC';
  const path = dark ? '#312E81' : '#FFFFFF';
  return (
    <svg className={className} viewBox="0 0 100 100" aria-hidden="true" focusable="false">
      <polyline points="6,68 50,90 94,68" fill="none" stroke={base} strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" />
      <polyline points="6,50 50,72 94,50" fill="none" stroke={middle} strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" />
      <polygon points="50,5 95,27 50,49 5,27" fill={top} stroke={top} strokeWidth="10" strokeLinejoin="round" />
      <path d="M30 30 C38 22 44 22 50 27 S62 32 72 25" fill="none" stroke={path} strokeWidth="4" strokeLinecap="round" />
      <circle cx="29" cy="30" r="4.5" fill={path} />
      <circle cx="73" cy="25" r="7" fill="#2DD4BF" />
    </svg>
  );
}

export function Wordmark() {
  return (
    <span className="brand-name">
      Study<span className="brand-hub">Hub</span>
    </span>
  );
}
