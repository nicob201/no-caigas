import { useEffect, useRef, useState } from 'react'
import { useSettling } from './useSettling'

// On a phone a long screen comes in two steps, each as tall as the screen. Step 2 is like a new screen, so the focus
// moves to its title, and its buttons, which sit where the button of step 1 was, ignore taps for a moment (useSettling).
export function useSecondStep() {
  const [step, setStep] = useState<1 | 2>(1)
  const { settling, settle } = useSettling(false)
  const secondTitle = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    if (step === 2) secondTitle.current?.focus()
  }, [step])

  return {
    step,
    settling,
    secondTitle,
    showSecond() {
      setStep(2)
      settle()
    },
  }
}
