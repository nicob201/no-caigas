import type { JSX } from 'react'

// Drawn for this project on a 24 px grid, stroke only.
const paths = {
  speaker: (
    <>
      <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" />
      <path d="M15.5 9a4.5 4.5 0 0 1 0 6" />
      <path d="M18 6.5a8 8 0 0 1 0 11" />
    </>
  ),
  stop: <rect x="6.5" y="6.5" width="11" height="11" rx="2" />,
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  help: <path d="M12 19.5s-7-4.3-7-9.6A3.9 3.9 0 0 1 12 7.6a3.9 3.9 0 0 1 7 2.3c0 5.3-7 9.6-7 9.6z" />,
  block: (
    <>
      <circle cx="12" cy="12" r="8" />
      <path d="M6.4 6.4l11.2 11.2" />
    </>
  ),
  doubleCheck: (
    <>
      <path d="M2.5 12.5l4 4 8.5-9" />
      <path d="M11 15.5l1 1 8.5-9" />
    </>
  ),
  signal: (
    <>
      <path d="M5 18v-2" />
      <path d="M9.5 18v-5" />
      <path d="M14 18v-8" />
      <path d="M18.5 18V7" />
    </>
  ),
  battery: (
    <>
      <rect x="2.5" y="7.5" width="17" height="10" rx="2.5" />
      <path d="M22 11v3" />
      <rect x="5" y="10" width="9" height="5" rx="1" fill="currentColor" stroke="none" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5.5" />
      <path d="M12 7.6v.4" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </>
  ),
  circle: <circle cx="12" cy="12" r="7.5" />,
  question: (
    <path d="M5 5.5h14a1.5 1.5 0 0 1 1.5 1.5v8a1.5 1.5 0 0 1-1.5 1.5h-8L7 20v-3.5H5A1.5 1.5 0 0 1 3.5 15V7A1.5 1.5 0 0 1 5 5.5z" />
  ),
} satisfies Record<string, JSX.Element>

export function Icon({ name }: { name: keyof typeof paths }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      {paths[name]}
    </svg>
  )
}
