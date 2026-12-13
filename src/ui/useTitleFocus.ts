import { useEffect, useRef } from 'react'

// Every screen change moves the focus to the title, so a screen reader starts reading from the top.
export function useTitleFocus() {
  const title = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    title.current?.focus()
  }, [])
  return title
}
