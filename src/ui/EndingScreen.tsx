import { useEffect, useId, useRef, useState } from 'react'
import type { ContactId, Decision, EndingView } from '../game/types'
import { ContactAvatar, TomasAvatar } from './avatars'
import { Icon } from './icons'
import { contactLabel, endingScreenText as t } from './text'
import { useTitleFocus } from './useTitleFocus'
import './EndingScreen.css'

type Props = {
  levelNumber: number
  totalLevels: number
  title: string
  view: EndingView
  decisions: Partial<Record<ContactId, Decision>>
  onRetry: () => void
  onNext: () => void
}

const contacts: ContactId[] = ['A', 'B']
const SETTLE_MS = 600

export function EndingScreen({ levelNumber, totalLevels, title, view, decisions, onRetry, onNext }: Props) {
  const uid = useId()
  const titleRef = useTitleFocus()
  const [step, setStep] = useState<1 | 2>(1) // on a phone: what happened, then what to do
  const [settling, setSettling] = useState(false)
  const lessonTitle = useRef<HTMLHeadingElement>(null)

  // The second step is like a new screen, so the focus moves to its title.
  useEffect(() => {
    if (step === 2) lessonTitle.current?.focus()
  }, [step])

  // The buttons of step 2 sit where "Ver qué hacer" was, so the second tap of a double tap must not reach them.
  useEffect(() => {
    if (!settling) return
    const timer = setTimeout(() => setSettling(false), SETTLE_MS)
    return () => clearTimeout(timer)
  }, [settling])

  function seeLesson() {
    setStep(2)
    setSettling(true)
  }

  return (
    <main className="sheet sheet-wide ending" data-step={step} data-settling={settling || undefined}>
      <div className="ending-step">
        <div className="ending-body stack">
          <div className="stack-small">
            <p className="level-label">{t.levelAndTitle(levelNumber, totalLevels, title)}</p>
            <h1 ref={titleRef} tabIndex={-1}>
              {t.titles[view.ending]}
            </h1>
          </div>
          <p className="ending-text">{view.endingText}</p>
          <div className="reveal">
            {contacts.map((id) => {
              const grandson = id !== view.scammer
              const helped = decisions[id] === 'help'
              return (
                <div key={id} className="reveal-card">
                  {grandson ? <TomasAvatar size="l" /> : <ContactAvatar size="l" letter={id} />}
                  <p className="label">{contactLabel(id)}</p>
                  <p className="reveal-who">{grandson ? t.grandson : t.scammer}</p>
                  <p className="reveal-you">
                    <Icon name={helped ? 'help' : 'block'} />
                    {helped ? t.helped : t.blocked}
                  </p>
                </div>
              )
            })}
          </div>
          <section className="clue" aria-labelledby={`${uid}-clue`}>
            <h2 id={`${uid}-clue`}>{t.clue}</h2>
            <p className="text-large">{view.clue}</p>
          </section>
        </div>
        <button type="button" className="btn btn-primary btn-large see-lesson" onClick={seeLesson}>
          {t.seeLesson}
        </button>
      </div>
      <div className="ending-step">
        <div className="ending-body stack">
          <section className="fridge-note" aria-labelledby={`${uid}-lesson`}>
            <h2 id={`${uid}-lesson`} ref={lessonTitle} tabIndex={-1}>
              {t.lesson}
            </h2>
            <p>{view.lesson}</p>
          </section>
          {view.fellForItPercent !== undefined && <p className="stat text-large">{t.stat(view.fellForItPercent)}</p>}
        </div>
        <div className="actions">
          <button type="button" className="btn btn-primary btn-large" onClick={onNext}>
            {levelNumber === totalLevels ? t.summary : t.next(levelNumber + 1)}
          </button>
          <button type="button" className="btn btn-secondary btn-large" onClick={onRetry}>
            {t.retry}
          </button>
        </div>
      </div>
    </main>
  )
}
