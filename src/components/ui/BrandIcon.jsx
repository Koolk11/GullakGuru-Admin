function BrandIcon({ className = 'h-11 w-11' }) {
  return (
    <svg
      viewBox="0 0 64 64"
      className={className}
      role="img"
      aria-label="Gullak Guru"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id="ggBg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#8fddb0" />
          <stop offset="100%" stopColor="#33b372" />
        </linearGradient>
        <linearGradient id="ggInner" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#f1fbf4" />
        </linearGradient>
      </defs>

      <rect x="4" y="4" width="56" height="56" rx="16" fill="url(#ggBg)" />
      <rect x="4.5" y="4.5" width="55" height="55" rx="15.5" fill="none" stroke="#dcf6e3" strokeWidth="1" />

      <rect x="16" y="15" width="32" height="34" rx="8" fill="url(#ggInner)" />
      <rect x="16.5" y="15.5" width="31" height="33" rx="7.5" fill="none" stroke="#bceccc" />
      <rect x="20" y="19" width="24" height="4" rx="2" fill="#33b372" opacity="0.24" />

      <path d="M20 39L32 27L44 39" fill="none" stroke="#1f5d3f" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="32" cy="27" r="3" fill="#33b372" />

      <path d="M31 54C36 53 39 49 39 44H23C23 49 26 53 31 54Z" fill="#ffffff" opacity="0.96" />
      <path d="M31.5 45C34.5 43 37 41 38.5 37.5" fill="none" stroke="#dcf6e3" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export default BrandIcon;
