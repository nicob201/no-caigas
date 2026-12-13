import type { ContactId, Player } from '../game/types'
import './avatars.css'

type Size = 'xs' | 's' | 'm' | 'l' | 'xl'

const hair = '#CFC8C0'

export function PlayerAvatar({ player, size }: { player: Player; size: Size }) {
  const marta = player === 'Marta'
  return (
    <span className={`avatar avatar-${size}`}>
      <svg viewBox="0 0 120 120" aria-hidden="true" focusable="false">
        <rect width="120" height="120" fill={marta ? '#FCEFC9' : '#E5ECF8'} />
        {marta && <circle cx="60" cy="25" r="13" fill={hair} />}
        <path d="M16 124c3-26 21-38 44-38s41 12 44 38z" fill={marta ? '#B0351C' : '#1D4A96'} />
        <path d="M52 76h16v12a8 8 0 0 1-16 0z" fill="#D29C76" />
        <ellipse cx="60" cy="57" rx={marta ? 27 : 24} ry={marta ? 28 : 25} fill={hair} />
        <ellipse cx="60" cy="62" rx="20" ry="23" fill="#E8BB94" />
        {marta ? (
          <path d="M39 57c2-13 11-20 21-20s19 7 21 20c-6-6-13-9-21-9s-15 3-21 9z" fill={hair} />
        ) : (
          <>
            <path d="M40 54c1-10 9-17 20-17s19 7 20 17c-4-3-6-8-8-8H48c-2 0-4 5-8 8z" fill={hair} />
            <path d="M49 74c4-3 8-3 11-1 3-2 7-2 11 1-3 3-8 3-11 1-3 2-8 2-11-1z" fill={hair} />
          </>
        )}
        <g fill="none" stroke="#2A201A" strokeWidth="2.5">
          <circle cx="51" cy="61" r="6.5" />
          <circle cx="69" cy="61" r="6.5" />
          <path d="M57.5 61h5" />
        </g>
        <path
          d={`M53 ${marta ? 74 : 80}q7 4 14 0`}
          fill="none"
          stroke="#2A201A"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </svg>
    </span>
  )
}

// Both unknown numbers get the exact same picture, so it never hints at who is who.
// Chats show the online dot; outside a chat the letter tells the two apart.
export function ContactAvatar({ size, letter }: { size: Size; letter?: ContactId }) {
  return (
    <span className={`avatar avatar-${size}`}>
      <svg viewBox="0 0 48 48" aria-hidden="true" focusable="false">
        <rect width="48" height="48" fill="#E9E0D3" />
        <circle cx="24" cy="19" r="8" fill="#9B8D80" />
        <path d="M8 48c1-10 7-17 16-17s15 7 16 17z" fill="#9B8D80" />
      </svg>
      {letter ? (
        <span className="avatar-letter" aria-hidden="true">
          {letter}
        </span>
      ) : (
        <span className="avatar-online" aria-hidden="true" />
      )}
    </span>
  )
}

// Shown only on the ending screen, once the player knows who was who.
export function TomasAvatar({ size }: { size: Size }) {
  return (
    <span className={`avatar avatar-${size}`}>
      <svg viewBox="0 0 120 120" aria-hidden="true" focusable="false">
        <rect width="120" height="120" fill="#F6EEE1" />
        <path d="M16 124c3-26 21-38 44-38s41 12 44 38z" fill="#3E6B4B" />
        <path d="M52 76h16v12a8 8 0 0 1-16 0z" fill="#C98F68" />
        <ellipse cx="60" cy="61" rx="20" ry="23" fill="#DFAA82" />
        <path
          d="M39 60c-3-17 8-28 22-28s24 9 21 27c-3-7-7-11-12-12-4 4-11 5-17 3-5 2-10 5-14 10z"
          fill="#3B2A20"
        />
        <circle cx="52" cy="63" r="2.6" fill="#2A201A" />
        <circle cx="68" cy="63" r="2.6" fill="#2A201A" />
        <path d="M53 74q7 4 14 0" fill="none" stroke="#2A201A" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    </span>
  )
}
