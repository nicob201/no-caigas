import { Icon } from './icons'
import { howItWorksText as t, notices } from './text'
import { useSettling } from './useSettling'
import { useTitleFocus } from './useTitleFocus'
import './fit.css'
import './HowItWorksScreen.css'

export function HowItWorksScreen({ withFreeQuestion, onContinue }: { withFreeQuestion: boolean; onContinue: () => void }) {
  const titleRef = useTitleFocus()
  const { settling } = useSettling(true)

  return (
    <main className="sheet stack fit how" data-settling={settling}>
      <div className="fit-body stack">
        <h1 ref={titleRef} className="how-title" tabIndex={-1}>
          {t.title}
        </h1>
        <ol className="how-list">
          {t.steps(withFreeQuestion).map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
        <p className="no-clock text-large">
          <Icon name="clock" />
          {t.noClock}
        </p>
        <div className="story-notice" role="note">
          <Icon name="info" />
          <p>{withFreeQuestion ? notices.beforeFirstLevel : notices.fictionalStory}</p>
        </div>
      </div>
      <button type="button" className="btn btn-primary btn-large" onClick={onContinue}>
        {t.start}
      </button>
    </main>
  )
}
