import { useEffect, useState } from 'react'
import { askBoth, finishLevel, speak } from './api/client'
import { savedAudio } from './audio/saved'
import { Game } from './Game'
import { Preview } from './ui/Preview'

// The permanent version on GitHub Pages has no AWS behind it: no free question, no statistic.
const isStatic = import.meta.env.MODE === 'static'

// shortcut: any #hash shows the screen preview instead of the game, until task 13 moves its specs onto the game.
export default function App() {
  const [hash, setHash] = useState(() => location.hash.slice(1))
  useEffect(() => {
    const update = () => setHash(location.hash.slice(1))
    addEventListener('hashchange', update)
    return () => removeEventListener('hashchange', update)
  }, [])

  // The preview shows screens with the free question, so the permanent version has none.
  if (isStatic) return <Game onListen={savedAudio} />

  return hash ? <Preview hash={hash} /> : <Game ask={askBoth} finish={finishLevel} onListen={speak} />
}
