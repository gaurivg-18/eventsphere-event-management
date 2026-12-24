export default function Brand({ light = false }) {
  return (
    <a
      className={`brand${light ? ' brand--light' : ''}`}
      href="#/"
      aria-label="EventSphere home"
    >
      <span className="brand-mark" aria-hidden="true">
        <svg viewBox="0 0 32 32" width="26" height="26" fill="none">
          <circle cx="16" cy="16" r="14" stroke="currentColor" strokeWidth="2.5" />
          <path
            d="M8 16c2.7-4 5.3-6 8-6s5.3 2 8 6c-2.7 4-5.3 6-8 6s-5.3-2-8-6Z"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <circle cx="16" cy="16" r="2.4" fill="currentColor" />
        </svg>
      </span>
      <span className="brand-name">EventSphere</span>
    </a>
  );
}
