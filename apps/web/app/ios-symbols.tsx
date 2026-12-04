import type { ReactNode } from 'react';

// Shared scalloped silhouette for the terminal, health and finance symbols.
const rosette =
  'M14.8 2.7c2.4-1.3 5.1-1 7.1.8 3-.7 6 .9 7.3 3.7 2.9.9 4.5 3.9 4.2 6.8 2.1 2.2 2.3 5.8.4 8.3.3 3.3-1.9 6.2-4.9 7.1-1.3 3.1-4.5 4.6-7.5 4-2.7 2.2-6.4 2-8.7-.4-3.2.4-6.2-1.7-7-4.8-3.1-1.4-4.6-4.7-3.8-7.7-2-2.8-1.7-6.2.6-8.7.1-3.3 2.4-6 5.6-6.5a7.4 7.4 0 0 1 6.7-2.6Z';

const modules = {
  library: (
    <>
      <rect
        x="12"
        y="1.8"
        width="21"
        height="27"
        rx="4.5"
        fill="#ffac29"
        transform="rotate(16 22 15)"
      />
      <g transform="rotate(-5 14 20)">
        <path
          d="M3 10.6A4.6 4.6 0 0 1 7.6 6h6.2l10.7 10.7v13.9a4.2 4.2 0 0 1-4.2 4.2H7.2A4.2 4.2 0 0 1 3 30.6Z"
          fill="#ffdf43"
        />
        <path d="M13.8 6v7.1a3.6 3.6 0 0 0 3.6 3.6h7.1Z" fill="#fff4ac" />
      </g>
    </>
  ),
  projects: (
    <>
      <path
        d="M2 8.3a4.8 4.8 0 0 1 4.8-4.8H12c1.4 0 2.3.4 3.3 1.4l2 1.9c.6.6 1.2.9 2.2.9h9.2a4.8 4.8 0 0 1 4.8 4.8v14.7c0 2.7-2 4.8-4.8 4.8H6.8A4.8 4.8 0 0 1 2 27.2Z"
        fill="#00b3f4"
      />
      <rect x="2" y="13" width="31.5" height="19" rx="4.4" fill="#43cdf5" />
    </>
  ),
  images: (
    <>
      <rect
        x="10.5"
        y="2"
        width="23.3"
        height="25.4"
        rx="4.7"
        transform="rotate(5 22 15)"
        fill="#009feb"
      />
      <g transform="rotate(-6 13 21)">
        <rect
          x="1.9"
          y="10.1"
          width="23.7"
          height="23.6"
          rx="4.6"
          fill="#48cff5"
        />
        <circle cx="17.6" cy="16.9" r="3.1" fill="#fff5c5" />
        <path
          d="m2 27.1 6.4-5.6a3.1 3.1 0 0 1 4.3.1l11.6 10.7c-.8.9-1.9 1.4-3.3 1.4H6.5a4.6 4.6 0 0 1-4.6-4.6Z"
          fill="#ffe891"
        />
      </g>
    </>
  ),
  tasks: (
    <>
      <circle cx="18" cy="18" r="16" fill="#8642db" />
      <path
        d="M18.4 8.3v9.8l-4.6 5.1"
        stroke="#fff"
        strokeWidth="2.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </>
  ),
  codex: (
    <>
      <path d={rosette} fill="#2268f5" />
      <path
        d="m11.1 13.5 3.4 4.1-3.4 4.4m7.7-.1h4.8"
        stroke="#fff"
        strokeWidth="3.2"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  ),
  plugins: (
    <>
      <path
        d="M27.4 28.1a14.2 14.2 0 1 1 4.2-14.2c1.3 5.2-1.3 10-5.1 10.4-3.8.6-6.7-2.2-7.6-5.5"
        stroke="#4cd7cb"
        strokeWidth="4.2"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M11.6 11c1.4-1.8 3.4-2 5.1-1.4 1.8-1.4 4.1-.8 5.3 1.1 2.5.9 3.4 3.1 2.8 5.2.8 2.2-.1 4.4-2.3 5.5-.8 2.2-3 3.2-5.2 2.5-2 1.2-4.2.7-5.4-1.5-2.3-.6-3.5-2.6-3.1-4.8-1.2-2.3-.2-4.9 2.1-5.9Z"
        fill="#00b5a9"
      />
    </>
  ),
  customize: (
    <>
      <path
        d="M5 10.1h26M5 25.1h26"
        stroke="#8a43d9"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <circle
        cx="21.8"
        cy="10.1"
        r="4.9"
        fill="#d9b6ff"
        stroke="#a25aef"
        strokeWidth="2.6"
      />
      <circle
        cx="13.1"
        cy="25.1"
        r="4.9"
        fill="#d9b6ff"
        stroke="#a25aef"
        strokeWidth="2.6"
      />
    </>
  ),
  health: (
    <path
      fill="#ff0860"
      fillRule="evenodd"
      d={
        rosette +
        ' M18 12.8c-4.7-4.9-12 .9-7.8 7.2 2.1 3 5.7 5.5 7.8 6.8 2.1-1.3 5.7-3.8 7.8-6.8 4.2-6.3-3.1-12.1-7.8-7.2Z'
      }
    />
  ),
  finance: (
    <>
      <path d={rosette} fill="#b1d900" />
      <path
        d="M22.1 13.4c-1.5-1.1-3.2-1.6-5.2-1.3-4.9.5-5.8 5.1.5 6.6 7.4 1.6 5.5 6.9.4 7-2.2.1-4.3-.6-6-1.9m6.4-14.4v2.5m-.3 14v2.6"
        stroke="#7ca804"
        fill="none"
        strokeWidth="2.7"
        strokeLinecap="round"
      />
    </>
  ),
  sites: (
    <>
      <rect x="3" y="3" width="14.2" height="14.2" rx="3.5" fill="#00a5ee" />
      <rect x="22.5" y="3" width="9.4" height="9.4" rx="2.9" fill="#00b7f5" />
      <rect x="3" y="22.2" width="9.4" height="9.4" rx="2.9" fill="#00b7f5" />
      <rect
        x="17.2"
        y="17.2"
        width="14.7"
        height="14.7"
        rx="3.5"
        fill="#48cff5"
      />
    </>
  ),
} satisfies Record<string, ReactNode>;

export type ModuleSymbolName = keyof typeof modules;

export function ModuleSymbol({
  name,
  size = 28,
}: {
  name: ModuleSymbolName;
  size?: number;
}) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      width={size}
      height={size}
      viewBox="0 0 36 36"
      stroke="none"
    >
      {modules[name]}
    </svg>
  );
}

const home =
  'M3.7 12.2a3.1 3.1 0 0 1 1.2-2.5l7.3-5.9a2.9 2.9 0 0 1 3.6 0l7.3 5.9a3.1 3.1 0 0 1 1.2 2.5v9.7c0 .9-.7 1.6-1.6 1.6h-5.8v-5.3a2.9 2.9 0 1 0-5.8 0v5.3H5.3a1.6 1.6 0 0 1-1.6-1.6Z';
const mascot =
  'M8.6 5c1.7-2.3 4.5-3.3 7.1-1.9 3.4-.5 6.4 1.7 6.9 4.7 2.6 1.8 3.8 4.7 2.3 7.6.6 3-1.1 5.8-4.1 6.8-1.7 2.7-4.9 3.9-7.8 2.6-3.4.9-6.5-1-7.4-3.8-3.2-1.1-4.5-4.4-3.1-7.5C1.7 9.8 4 6.4 7.1 6.1Z';
const eyes = 'M8.3 12.4c.7-1 1.8-1.2 2.8-.3m4.5 0c.8-1 1.9-1.2 2.9-.3';

export function TabSymbol({
  name,
  active = false,
  size = 24,
}: {
  name: 'home' | 'chat' | 'more';
  active?: boolean;
  size?: number;
}) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      width={size}
      height={size}
      viewBox="0 0 28 28"
      fill={active ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {name === 'home' && <path d={home} />}
      {name === 'chat' && (
        <>
          <path d={mascot} />
          <path
            d={eyes}
            fill="none"
            stroke={active ? 'var(--ios-active-face, Canvas)' : 'currentColor'}
            strokeWidth="1.9"
          />
        </>
      )}
      {name === 'more' && (
        <>
          <circle cx="7.7" cy="7.7" r="4.2" />
          <circle cx="20.3" cy="7.7" r="4.2" />
          <circle cx="7.7" cy="20.3" r="4.2" />
          <circle cx="20.3" cy="20.3" r="4.2" />
        </>
      )}
    </svg>
  );
}
