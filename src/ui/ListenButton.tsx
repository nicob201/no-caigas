import { useEffect, useRef, useState } from 'react'
import { Icon } from './icons'
import { listenText } from './text'
import './ListenButton.css'

type Status = keyof typeof listenText

let playing: HTMLAudioElement | undefined // one voice at a time, across every button on screen

export function ListenButton({
  text,
  onListen,
}: {
  text: string
  onListen: (text: string) => Promise<string | undefined>
}) {
  const [status, setStatus] = useState<Status>('ready')
  const audio = useRef<HTMLAudioElement>(undefined)
  const attempt = useRef(0) // a click or leaving the screen cancels an audio still loading
  const refused = useRef(0) // times in a row the browser would not play it

  useEffect(
    () => () => {
      attempt.current++
      audio.current?.pause()
    },
    [],
  )

  async function toggle() {
    const current = ++attempt.current
    if (status !== 'ready') {
      audio.current?.pause()
      setStatus('ready')
      return
    }
    setStatus('loading')
    const url = await onListen(text)
    if (current !== attempt.current) return
    if (!url) {
      setStatus('unavailable')
      return
    }
    playing?.pause()
    const next = new Audio(url)
    next.onpause = () => setStatus('ready') // also fires when it ends or another button starts
    audio.current = next
    playing = next
    setStatus('playing')
    next.play().then(
      () => {
        refused.current = 0
      },
      (error: unknown) => {
        const name = error instanceof DOMException ? error.name : undefined
        // AbortError: stopped before it started, the pause already set the button back.
        if (name === 'AbortError' || current !== attempt.current) return
        if (name !== 'NotAllowedError') {
          setStatus('unavailable')
          return
        }
        // The audio arrived too long after the tap: nothing is playing, so forget it, and the next tap plays it
        // at once. If it is refused again, with the audio already here, the browser blocks sound: say so.
        if (playing === next) playing = undefined
        audio.current = undefined
        refused.current++
        setStatus(refused.current > 1 ? 'unavailable' : 'ready')
      },
    )
  }

  return (
    <button type="button" className="listen" data-status={status} disabled={status === 'unavailable'} onClick={toggle}>
      <Icon name={status === 'playing' ? 'stop' : 'speaker'} />
      <span>{listenText[status]}</span>
    </button>
  )
}
