import { levelOf, introText as t } from './text'
import { useSettling } from './useSettling'
import { useTitleFocus } from './useTitleFocus'
import './fit.css'

type Props = {
  levelNumber: number
  totalLevels: number
  title: string
  intro: string
  onContinue: () => void
}

export function LevelIntroScreen({ levelNumber, totalLevels, title, intro, onContinue }: Props) {
  const titleRef = useTitleFocus()
  const { settling } = useSettling(true)

  return (
    <main className="sheet stack fit" data-settling={settling}>
      <div className="fit-body stack">
        <div className="stack-small">
          <p className="level-label">{levelOf(levelNumber, totalLevels)}</p>
          <h1 ref={titleRef} tabIndex={-1}>
            {title}
          </h1>
        </div>
        <p className="story-text">{intro}</p>
      </div>
      <button type="button" className="btn btn-primary btn-large" onClick={onContinue}>
        {t.open}
      </button>
    </main>
  )
}
