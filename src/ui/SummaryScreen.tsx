import type { Ending } from '../game/types'
import { Icon } from './icons'
import { endingScreenText, summaryText as t } from './text'
import { useSecondStep } from './useSecondStep'
import { useTitleFocus } from './useTitleFocus'
import './fit.css'
import './fridge-note.css'
import './SummaryScreen.css'

type Props = {
  results: { title: string; ending: Ending }[]
  solved: number
  onPlayAgain: () => void
}

export function SummaryScreen({ results, solved, onPlayAgain }: Props) {
  const titleRef = useTitleFocus()
  const { step, settling, secondTitle, showSecond } = useSecondStep() // on a phone: how it went, then what to remember

  return (
    <main className="sheet sheet-wide steps summary" data-step={step} data-settling={settling}>
      <div className="step">
        <div className="step-body stack">
          <h1 ref={titleRef} tabIndex={-1}>
            {t.solved(solved, results.length)}
          </h1>
          <ol className="results">
            {results.map(({ title, ending }, index) => (
              <li key={title}>
                <Icon name={ending === 'win' ? 'check' : 'circle'} />
                <span className="result-level">{t.level(index + 1, title)}</span>
                <span className="result-ending">{endingScreenText.titles[ending]}</span>
              </li>
            ))}
          </ol>
        </div>
        <button type="button" className="btn btn-primary btn-large step-next" onClick={showSecond}>
          {t.seeAdvice}
        </button>
      </div>
      <div className="step">
        <div className="step-body stack">
          <section className="fridge-note" aria-labelledby="remember">
            <h2 id="remember" ref={secondTitle} tabIndex={-1}>
              {t.rememberTitle}
            </h2>
            <ol>
              {t.advice.map(({ lead, text }) => (
                <li key={lead}>
                  <strong>{lead}</strong> {text}
                </li>
              ))}
            </ol>
          </section>
          <p className="closing">{t.closing}</p>
        </div>
        <div className="actions">
          <button type="button" className="btn btn-primary btn-large" onClick={onPlayAgain}>
            {t.playAgain}
          </button>
        </div>
      </div>
    </main>
  )
}
