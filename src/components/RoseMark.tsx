export function RoseMark({ className = "brand-mark" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 64 64" aria-hidden="true">
      <rect x="2" y="2" width="60" height="60" rx="16" fill="#161215" stroke="rgba(246,241,234,0.16)" />
      <g fill="#c4454f">
        <ellipse cx="32" cy="18.5" rx="7.2" ry="9.2" />
        <ellipse cx="41.6" cy="25.2" rx="7.2" ry="9.2" transform="rotate(72 41.6 25.2)" />
        <ellipse cx="38" cy="36.2" rx="7.2" ry="9.2" transform="rotate(144 38 36.2)" />
        <ellipse cx="26" cy="36.2" rx="7.2" ry="9.2" transform="rotate(216 26 36.2)" />
        <ellipse cx="22.4" cy="25.2" rx="7.2" ry="9.2" transform="rotate(288 22.4 25.2)" />
      </g>
      <circle cx="32" cy="28.2" r="5.4" fill="#ebc98a" />
      <circle cx="32" cy="28.2" r="2.3" fill="#8d2430" />
      <path d="M32 34.2v16.2" stroke="#f6f1ea" strokeWidth="2.1" strokeLinecap="round" />
      <path
        d="M32 44.5c-4.6.2-7.6 2.4-9.2 5.4"
        stroke="#d4a15a"
        strokeWidth="1.8"
        fill="none"
        strokeLinecap="round"
      />
    </svg>
  );
}
