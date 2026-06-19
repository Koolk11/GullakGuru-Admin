import { useId } from 'react';
import { cn } from '../../utils/cn';

function BrandLogo({ className = 'w-56', withTagline = true }) {
  const logoId = useId().replace(/:/g, '');
  const bgGradient = `${logoId}-bg`;
  const rimGradient = `${logoId}-rim`;
  const bodyGradient = `${logoId}-body`;
  const bodyShadow = `${logoId}-body-shadow`;
  const earGradient = `${logoId}-ear`;
  const noseGradient = `${logoId}-nose`;
  const coinGradient = `${logoId}-coin`;
  const capGradient = `${logoId}-cap`;

  return (
    <svg
      viewBox={withTagline ? '0 0 760 760' : '0 0 760 520'}
      className={cn('h-auto', className)}
      role="img"
      aria-label="Gullak Guru"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <radialGradient id={bgGradient} cx="50%" cy="42%" r="65%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#F7F2EA" />
        </radialGradient>
        <linearGradient id={rimGradient} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFF8E7" />
          <stop offset="100%" stopColor="#F2E8D9" />
        </linearGradient>
        <linearGradient id={bodyGradient} x1="20%" y1="20%" x2="85%" y2="85%">
          <stop offset="0%" stopColor="#FFD85B" />
          <stop offset="50%" stopColor="#FFB31B" />
          <stop offset="100%" stopColor="#FF6F12" />
        </linearGradient>
        <linearGradient id={bodyShadow} x1="30%" y1="10%" x2="90%" y2="100%">
          <stop offset="0%" stopColor="#FFC331" stopOpacity="0" />
          <stop offset="100%" stopColor="#E95D10" stopOpacity="0.65" />
        </linearGradient>
        <linearGradient id={earGradient} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFC93C" />
          <stop offset="100%" stopColor="#FF6F12" />
        </linearGradient>
        <linearGradient id={noseGradient} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFC83A" />
          <stop offset="100%" stopColor="#FF9B16" />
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
      </defs>

      <circle cx="380" cy="300" r="286" fill={`url(#${bgGradient})`} />

      <circle cx="150" cy="316" r="40" fill={`url(#${coinGradient})`} stroke="#EE8B00" strokeWidth="12" />
      <path d="M137 317c0-10 8-18 21-18s21 8 21 18-6 13-21 18-21 8-21 18 9 18 21 18 21-8 21-18" stroke="#E57D00" strokeWidth="10" strokeLinecap="round" fill="none" />

      <circle cx="610" cy="316" r="40" fill={`url(#${coinGradient})`} stroke="#EE8B00" strokeWidth="12" />
      <path d="M597 317c0-10 8-18 21-18s21 8 21 18-6 13-21 18-21 8-21 18 9 18 21 18 21-8 21-18" stroke="#E57D00" strokeWidth="10" strokeLinecap="round" fill="none" />

      <path
        d="M380 84 510 142 455 173 305 173 250 142Z"
        fill={`url(#${capGradient})`}
        stroke="#041D35"
        strokeWidth="16"
        strokeLinejoin="round"
      />
      <path d="M302 119h120" stroke="#FFFFFF" strokeWidth="16" strokeLinecap="round" />
      <path d="M503 148h34v43" stroke="#041D35" strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M537 191c0 12-9 22-20 22s-20-10-20-22c0-7 4-14 20-28 16 14 20 21 20 28Z" fill="#041D35" />

      <circle cx="380" cy="168" r="44" fill={`url(#${coinGradient})`} stroke="#EE8B00" strokeWidth="14" />
      <path d="M380 144v48m-16-32c0-7 7-12 16-12s16 5 16 12-6 10-16 13-16 6-16 13 7 12 16 12 16-5 16-12" stroke="#071F37" strokeWidth="12" strokeLinecap="round" fill="none" />

      <path d="M258 246c-37 0-65 27-71 58 27-9 56-16 91-16-4-20-11-38-20-42Z" fill={`url(#${rimGradient})`} />
      <path d="M268 246c-36 0-60 24-67 53 25-8 51-14 82-15-4-17-9-31-15-38Z" fill={`url(#${earGradient})`} stroke="#041D35" strokeWidth="16" strokeLinejoin="round" />
      <path d="M502 246c37 0 65 27 71 58-27-9-56-16-91-16 4-20 11-38 20-42Z" fill={`url(#${rimGradient})`} />
      <path d="M492 246c36 0 60 24 67 53-25-8-51-14-82-15 4-17 9-31 15-38Z" fill={`url(#${earGradient})`} stroke="#041D35" strokeWidth="16" strokeLinejoin="round" />

      <path
        d="M380 214c-116 0-210 82-210 183 0 43 17 79 48 106v88h56v-61c32 10 68 15 106 15 37 0 73-5 105-15v61h56v-88c31-27 49-63 49-106 0-101-94-183-210-183Z"
        fill={`url(#${bodyGradient})`}
        stroke="#041D35"
        strokeWidth="18"
        strokeLinejoin="round"
      />
      <path
        d="M380 214c-116 0-210 82-210 183 0 43 17 79 48 106v88h56v-61c32 10 68 15 106 15 37 0 73-5 105-15v61h56v-88c31-27 49-63 49-106 0-101-94-183-210-183Z"
        fill={`url(#${bodyShadow})`}
      />
      <path d="M226 290c32-42 91-72 154-72 33 0 64 7 92 20" stroke="#FFEFC8" strokeWidth="18" strokeLinecap="round" opacity="0.9" />
      <path d="M216 336c-8 22-12 45-12 69 0 35 10 66 30 92" stroke="#FFFFFF" strokeWidth="20" strokeLinecap="round" opacity="0.92" />
      <path d="M258 311c33-31 74-50 122-58" stroke="#FFF7E2" strokeWidth="30" strokeLinecap="round" opacity="0.95" />
      <rect x="329" y="273" width="102" height="28" rx="14" fill="#0A1F36" opacity="0.96" />

      <circle cx="297" cy="391" r="23" fill="#0A1F36" />
      <circle cx="463" cy="391" r="23" fill="#0A1F36" />
      <circle cx="290" cy="384" r="8" fill="#FFFFFF" opacity="0.95" />
      <circle cx="456" cy="384" r="8" fill="#FFFFFF" opacity="0.95" />

      <ellipse cx="380" cy="452" rx="67" ry="60" fill="#FFFFFF" />
      <ellipse cx="380" cy="452" rx="55" ry="48" fill={`url(#${noseGradient})`} stroke="#041D35" strokeWidth="18" />
      <ellipse cx="359" cy="452" rx="14" ry="22" fill="#041D35" />
      <ellipse cx="401" cy="452" rx="14" ry="22" fill="#041D35" />
      <path d="M381 516c11 7 28 7 39 0" stroke="#041D35" strokeWidth="12" strokeLinecap="round" />

      <path d="M532 408c17 0 31 14 31 31s-14 31-31 31" fill="none" stroke="#041D35" strokeWidth="18" strokeLinecap="round" />
      <path d="M272 541v50" stroke="#041D35" strokeWidth="18" strokeLinecap="round" />
      <path d="M488 541v50" stroke="#041D35" strokeWidth="18" strokeLinecap="round" />

      <path d="M170 615h36m42 0h264m42 0h36" stroke="#041D35" strokeWidth="14" strokeLinecap="round" />
      <circle cx="200" cy="520" r="7" fill="#F18B00" />
      <circle cx="560" cy="520" r="7" fill="#F18B00" />

      {withTagline ? (
        <>
          <text x="380" y="696" textAnchor="middle" fill="#041D35" fontSize="78" fontWeight="900" letterSpacing="1" fontFamily="Inter, Arial, sans-serif">
            GULLAK GURU
          </text>
          <text x="380" y="742" textAnchor="middle" fill="#FF7A12" fontSize="34" fontWeight="800" letterSpacing="3" fontFamily="Inter, Arial, sans-serif">
            SMART KIDS, SMART MONEY
          </text>
        </>
      ) : null}
    </svg>
  );
}

export default BrandLogo;
