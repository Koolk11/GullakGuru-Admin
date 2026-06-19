import { useId } from 'react';

function BrandIcon({ className = 'h-11 w-11' }) {
  const iconId = useId().replace(/:/g, '');
  const bgGradient = `${iconId}-bg`;
  const bodyGradient = `${iconId}-body`;
  const shadowGradient = `${iconId}-shadow`;
  const earGradient = `${iconId}-ear`;
  const noseGradient = `${iconId}-nose`;
  const coinGradient = `${iconId}-coin`;
  const capGradient = `${iconId}-cap`;

  return (
    <svg
      viewBox="0 0 180 180"
      className={className}
      role="img"
      aria-label="Gullak Guru"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <radialGradient id={bgGradient} cx="50%" cy="42%" r="65%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#f7f2ea" />
        </radialGradient>
        <linearGradient id={bodyGradient} x1="20%" y1="20%" x2="85%" y2="85%">
          <stop offset="0%" stopColor="#FFD85B" />
          <stop offset="50%" stopColor="#FFB31B" />
          <stop offset="100%" stopColor="#FF6F12" />
        </linearGradient>
        <linearGradient id={shadowGradient} x1="30%" y1="10%" x2="90%" y2="100%">
          <stop offset="0%" stopColor="#FFC331" stopOpacity="0" />
          <stop offset="100%" stopColor="#E95D10" stopOpacity="0.65" />
        </linearGradient>
        <linearGradient id={earGradient} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFC93C" />
          <stop offset="100%" stopColor="#FF6F12" />
        </linearGradient>
        <linearGradient id={coinGradient} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFF0A6" />
          <stop offset="55%" stopColor="#FFC52D" />
          <stop offset="100%" stopColor="#F18B00" />
        </linearGradient>
        <linearGradient id={capGradient} x1="10%" y1="15%" x2="92%" y2="92%">
          <stop offset="0%" stopColor="#0B2944" />
          <stop offset="100%" stopColor="#031A31" />
        </linearGradient>
        <linearGradient id={noseGradient} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFC83A" />
          <stop offset="100%" stopColor="#FF9B16" />
        </linearGradient>
      </defs>

      <circle cx="90" cy="90" r="84" fill={`url(#${bgGradient})`} />

      <circle cx="32" cy="90" r="12" fill={`url(#${coinGradient})`} stroke="#EE8B00" strokeWidth="4" />
      <path d="M28 90c0-3 2.5-5 6-5s6 2 6 5-2 3.5-6 5-6 2-6 5 2.5 5 6 5 6-2 6-5" fill="none" stroke="#E57D00" strokeWidth="3" strokeLinecap="round" />

      <circle cx="148" cy="90" r="12" fill={`url(#${coinGradient})`} stroke="#EE8B00" strokeWidth="4" />
      <path d="M144 90c0-3 2.5-5 6-5s6 2 6 5-2 3.5-6 5-6 2-6 5 2.5 5 6 5 6-2 6-5" fill="none" stroke="#E57D00" strokeWidth="3" strokeLinecap="round" />

      <path
        d="M90 24 130 42 112 52 68 52 50 42Z"
        fill={`url(#${capGradient})`}
        stroke="#041D35"
        strokeWidth="4.5"
        strokeLinejoin="round"
      />
      <path d="M66 35h38" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" />
      <path d="M128 44h9v12" stroke="#041D35" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M137 56c0 3-2 5.5-5 5.5s-5-2.5-5-5.5c0-2 1-3.6 5-7 4 3.4 5 5 5 7Z" fill="#041D35" />
      <circle cx="90" cy="50" r="12" fill={`url(#${coinGradient})`} stroke="#EE8B00" strokeWidth="4" />
      <path d="M90 43v14m-4-9c0-2 1.8-3.4 4-3.4s4 1.4 4 3.4-1.5 2.6-4 3.4-4 1.5-4 3.4 1.8 3.4 4 3.4 4-1.4 4-3.4" stroke="#071F37" strokeWidth="3" strokeLinecap="round" fill="none" />

      <path d="M55 70c-8 0-14 6-15 13 6-2 12-3 19-3-1-4-3-8-4-10Z" fill="#FFF8E7" />
      <path d="M58 70c-7 0-12 5-14 11 5-2 10-3 17-3-1-3-2-6-3-8Z" fill={`url(#${earGradient})`} stroke="#041D35" strokeWidth="4" strokeLinejoin="round" />
      <path d="M125 70c8 0 14 6 15 13-6-2-12-3-19-3 1-4 3-8 4-10Z" fill="#FFF8E7" />
      <path d="M122 70c7 0 12 5 14 11-5-2-10-3-17-3 1-3 2-6 3-8Z" fill={`url(#${earGradient})`} stroke="#041D35" strokeWidth="4" strokeLinejoin="round" />

      <path d="M90 60c-32 0-58 23-58 50 0 12 5 22 13 30v21h15v-15c9 3 19 4 30 4s21-1 30-4v15h15v-21c8-8 13-18 13-30 0-27-26-50-58-50Z" fill={`url(#${bodyGradient})`} stroke="#041D35" strokeWidth="5" />
      <path d="M90 60c-32 0-58 23-58 50 0 12 5 22 13 30v21h15v-15c9 3 19 4 30 4s21-1 30-4v15h15v-21c8-8 13-18 13-30 0-27-26-50-58-50Z" fill={`url(#${shadowGradient})`} />
      <path d="M48 87c8-12 22-20 39-22" fill="none" stroke="#FFF7E2" strokeWidth="8" strokeLinecap="round" />
      <path d="M42 98c-2 6-3 12-3 18 0 9 3 18 8 25" fill="none" stroke="#FFFFFF" strokeWidth="7" strokeLinecap="round" />
      <rect x="76" y="76" width="28" height="8" rx="4" fill="#0A1F36" />

      <circle cx="68" cy="102" r="5.5" fill="#0A1F36" />
      <circle cx="112" cy="102" r="5.5" fill="#0A1F36" />
      <circle cx="66.5" cy="100.5" r="1.8" fill="#FFFFFF" />
      <circle cx="110.5" cy="100.5" r="1.8" fill="#FFFFFF" />

      <ellipse cx="90" cy="121" rx="18" ry="16" fill="#FFFFFF" />
      <ellipse cx="90" cy="121" rx="14" ry="12" fill={`url(#${noseGradient})`} stroke="#041D35" strokeWidth="5" />
      <ellipse cx="85" cy="121" rx="3.2" ry="4.8" fill="#041D35" />
      <ellipse cx="95" cy="121" rx="3.2" ry="4.8" fill="#041D35" />

      <path d="M90 136c3 2 6 2 9 0" stroke="#041D35" strokeWidth="3" strokeLinecap="round" />
      <path d="M132 114c5 0 8 4 8 8s-3 8-8 8" fill="none" stroke="#041D35" strokeWidth="5" strokeLinecap="round" />

      <path d="M59 146v15M121 146v15" stroke="#041D35" strokeWidth="5" strokeLinecap="round" />
      <path d="M34 162h15m18 0h46m18 0h15" stroke="#041D35" strokeWidth="5" strokeLinecap="round" />
    </svg>
  );
}

export default BrandIcon;
