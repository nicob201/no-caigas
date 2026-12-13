import { useState } from 'react'
import type { Player } from '../game/types'
import { PlayerAvatar } from './avatars'
import { Icon } from './icons'
import { Logo } from './Logo'
import { homeText as t } from './text'
import { useTitleFocus } from './useTitleFocus'
import './fit.css'
import './HomeScreen.css'

const players: Player[] = ['Marta', 'Rodolfo']

export function HomeScreen({ onStart }: { onStart: (player: Player) => void }) {
  const titleRef = useTitleFocus()
  const [player, setPlayer] = useState<Player>('Marta')

  return (
    <main className="sheet stack fit">
      <div className="fit-body stack">
        <div className="logo">
          <Logo />
          <h1 ref={titleRef} tabIndex={-1}>
            {t.name}
          </h1>
        </div>
        <div className="stack-small">
          <p className="premise">{t.premise}</p>
          <p className="text-large">{t.goal}</p>
        </div>
        <fieldset className="choose">
          <legend>{t.whoPlays}</legend>
          <div className="players">
            {players.map((name) => (
              <label key={name} className="player-card">
                <input type="radio" name="player" value={name} checked={player === name} onChange={() => setPlayer(name)} />
                <PlayerAvatar player={name} size="xl" />
                <span className="player-name">
                  <Icon name="check" />
                  {name}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      </div>
      <button type="button" className="btn btn-primary btn-large" onClick={() => onStart(player)}>
        {t.start}
      </button>
    </main>
  )
}
