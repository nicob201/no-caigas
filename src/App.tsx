import { useEffect, useState } from 'react'
import { askBoth, finishLevel, speak } from './api/client'
import { Game } from './Game'
import { Preview } from './ui/Preview'

// shortcut: any #hash shows the screen preview instead of the game, until task 13 moves its specs onto the game.
export default function App() {
  const [hash, setHash] = useState(() => location.hash.slice(1))
  useEffect(() => {
    const update = () => setHash(location.hash.slice(1))
    addEventListener('hashchange', update)
    return () => removeEventListener('hashchange', update)
  }, [])

  return hash ? <Preview hash={hash} /> : <Game ask={askBoth} finish={finishLevel} onListen={speak} />
}
