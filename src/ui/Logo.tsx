// Two speech bubbles, one of them yellow: two voices, and you have to tell them apart.
export function Logo() {
  return (
    <svg className="logo-mark" viewBox="0 0 72 72" aria-hidden="true" focusable="false">
      <path
        d="M10 6h30a8 8 0 0 1 8 8v16a8 8 0 0 1-8 8H22l-10 9v-9h-2a8 8 0 0 1-8-8V14a8 8 0 0 1 8-8z"
        fill="var(--accent)"
      />
      <path
        d="M34 26h28a8 8 0 0 1 8 8v16a8 8 0 0 1-8 8h-2v9l-10-9H34a8 8 0 0 1-8-8V34a8 8 0 0 1 8-8z"
        fill="var(--mustard)"
        stroke="var(--surface)"
        strokeWidth="4"
      />
    </svg>
  )
}
