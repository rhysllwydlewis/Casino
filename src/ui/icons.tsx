import type { ReactElement } from 'react';

/** Icon set. All strokes use the shared gold gradient (#ig) defined once in <IconDefs/>. */
export function IconDefs() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
      <defs>
        <linearGradient id="ig" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="32">
          <stop offset="0" stopColor="#fff3b0" />
          <stop offset=".5" stopColor="#e8b83a" />
          <stop offset="1" stopColor="#a8741a" />
        </linearGradient>
        <linearGradient id="ig2" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="32">
          <stop offset="0" stopColor="#5a3a00" />
          <stop offset="1" stopColor="#2a1800" />
        </linearGradient>
      </defs>
    </svg>
  );
}

const P: Record<string, ReactElement> = {
  menu: <path d="M5 8h22M5 16h22M5 24h22" />,
  sound: (
    <>
      <path d="M5 12h5l7-6v20l-7-6H5z" />
      <path d="M21 11c2 2 2 8 0 10M24 8c4 4 4 12 0 16" />
    </>
  ),
  soundOff: (
    <>
      <path d="M5 12h5l7-6v20l-7-6H5z" />
      <path d="M22 12l7 8M29 12l-7 8" />
    </>
  ),
  music: (
    <>
      <path d="M12 24V7l14-3v17" />
      <circle cx="9" cy="24" r="3.5" />
      <circle cx="23" cy="21" r="3.5" />
    </>
  ),
  fullscreen: <path d="M5 12V5h7M20 5h7v7M27 20v7h-7M12 27H5v-7" />,
  exitFs: <path d="M12 5v7H5M27 12h-7V5M20 27v-7h7M5 20h7v7" />,
  info: (
    <>
      <circle cx="16" cy="16" r="11" />
      <path d="M16 14v8M16 9.5v.5" />
    </>
  ),
  book: (
    <>
      <path d="M6 6h8a3 3 0 0 1 3 3v17a3 3 0 0 0-3-3H6zM26 6h-8a3 3 0 0 0-3 3v17a3 3 0 0 1 3-3h8z" />
    </>
  ),
  reset: (
    <>
      <path d="M26 16a10 10 0 1 1-3.5-7.6" />
      <path d="M26 5v6h-6" />
    </>
  ),
  close: <path d="M7 7l18 18M25 7L7 25" />,
  plus: <path d="M16 7v18M7 16h18" />,
  minus: <path d="M7 16h18" />,
  bolt: <path d="M18 3L7 18h8l-2 11 12-16h-8z" />,
  spin: (
    <>
      <path d="M25.5 12A10.5 10.5 0 0 0 7 10" />
      <path d="M6.5 20A10.5 10.5 0 0 0 25 22" />
      <path d="M26 4v8h-8M6 28v-8h8" />
    </>
  ),
  stop: <rect x="8" y="8" width="16" height="16" rx="2" />,
  wrench: <path d="M20 5a7 7 0 0 0-5 9L5 24l3 3 10-10a7 7 0 0 0 9-5l-4 3-4-1-1-4z" />,
  check: <path d="M6 17l7 7L26 8" />,
  dice: (
    <>
      <rect x="5" y="5" width="22" height="22" rx="4" />
      <circle cx="11" cy="11" r="1.6" />
      <circle cx="21" cy="21" r="1.6" />
      <circle cx="16" cy="16" r="1.6" />
    </>
  ),
};

export function Icon({ name, size = 28 }: { name: keyof typeof P | string; size?: number }) {
  return (
    <svg className="icon" width={size} height={size} viewBox="0 0 32 32" fill="none" stroke="url(#ig)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {P[name]}
    </svg>
  );
}
