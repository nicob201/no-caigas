import { useEffect, useState } from 'react'

const SETTLE_MS = 600

// A screen whose button sits where the button of the previous one was: for a moment its buttons ignore taps
// (data-settling, see fit.css), so the second tap of a double tap cannot press them. `opening` starts it when the
// screen appears; settle() starts it again, for a step that opens inside the screen.
export function useSettling(opening: boolean) {
  const [settling, setSettling] = useState(opening)

  useEffect(() => {
    if (!settling) return
    const timer = setTimeout(() => setSettling(false), SETTLE_MS)
    return () => clearTimeout(timer)
  }, [settling])

  return { settling: settling || undefined, settle: () => setSettling(true) }
}
