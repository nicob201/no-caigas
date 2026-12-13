import { useEffect, useState } from 'react'
import type { AskResult } from './api/client'
import type { Level } from './game/types'
import { Game } from './Game'
import { Preview } from './ui/Preview'

// Until task 8 connects the AI, the free question gets the prepared answers of the level.
const askPrepared = (level: Level): Promise<AskResult> => Promise.resolve({ status: 'answered', ...level.fallbacks })

// shortcut: any #hash shows the screen preview instead of the game, until task 13 moves its specs onto the game.
export default function App() {
  const [hash, setHash] = useState(() => location.hash.slice(1))
  useEffect(() => {
    const update = () => setHash(location.hash.slice(1))
    addEventListener('hashchange', update)
    return () => removeEventListener('hashchange', update)
  }, [])

  return hash ? <Preview hash={hash} /> : <Game ask={askPrepared} />
}
