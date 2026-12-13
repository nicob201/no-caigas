import { useEffect, useRef, useState } from 'react'

const SETTLE_MS = 600

// On a phone a long screen comes in two steps, each as tall as the screen. Step 2 is like a new screen, so the focus
// moves to its title. Its buttons sit where the button of step 1 was, so for a moment they ignore taps (data-settling,
// see fit.css): the second tap of a double tap must not press one of them.
export function useSecondStep() {
  const [step, setStep] = useState<1 | 2>(1)
  const [settling, setSettling] = useState(false)
  const secondTitle = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    if (step === 2) secondTitle.current?.focus()
  }, [step])

  useEffect(() => {
    if (!settling) return
    const timer = setTimeout(() => setSettling(false), SETTLE_MS)
    return () => clearTimeout(timer)
  }, [settling])

  return {
    step,
    settling: settling || undefined,
    secondTitle,
    showSecond() {
      setStep(2)
      setSettling(true)
    },
  }
}
