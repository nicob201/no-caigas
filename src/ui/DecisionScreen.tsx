import { useId, useState, type KeyboardEvent } from 'react'
import type { ChatView, ContactId, Decision } from '../game/types'
import { ContactAvatar } from './avatars'
import { Icon } from './icons'
import { ListenButton } from './ListenButton'
import { chatText, decisionText as t } from './text'
import { useTitleFocus } from './useTitleFocus'
import './messages.css'
import './tabs.css'
import './DecisionScreen.css'

type Props = {
  chats: [ChatView, ChatView]
  decisions: Partial<Record<ContactId, Decision>>
  onDecide: (contact: ContactId, decision: Decision) => void
  onConfirm: () => void
  onListen?: (text: string) => Promise<string | undefined> // without it, no "Escuchar"
}

const choices: Decision[] = ['help', 'block']

export function DecisionScreen({ chats, decisions, onDecide, onConfirm, onListen }: Props) {
  const uid = useId()
  const titleRef = useTitleFocus()
  const [open, setOpen] = useState<ContactId>('A') // on a phone, one number at a time
  const tabId = (id: ContactId) => `${uid}-tab-${id}`
  const cardId = (id: ContactId) => `${uid}-card-${id}`
  const missing = chats.filter((chat) => !decisions[chat.id])
  const missingHint = missing.length === 2 ? t.missingBoth : missing[0] && t.missingOne(missing[0].label)

  function onTabKey(event: KeyboardEvent) {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    const other = open === 'A' ? 'B' : 'A'
    setOpen(other)
    document.getElementById(tabId(other))?.focus()
  }

  return (
    <main className="sheet sheet-wide stack decision">
      <h1 ref={titleRef} tabIndex={-1}>
        {t.title}
      </h1>
      <p className="text-large decision-intro">{t.intro}</p>
      <div className="decision-tabs" role="tablist" aria-label={t.numbers} onKeyDown={onTabKey}>
        {chats.map((chat) => {
          const decision = decisions[chat.id]
          return (
            <button
              key={chat.id}
              type="button"
              role="tab"
              id={tabId(chat.id)}
              className="tab"
              aria-selected={open === chat.id}
              aria-controls={cardId(chat.id)}
              tabIndex={open === chat.id ? 0 : -1}
              onClick={() => setOpen(chat.id)}
            >
              <span className="tab-text">
                <span className="tab-name">{chat.label}</span>
                <span className="tab-status">{decision ? (decision === 'help' ? t.help : t.block) : t.notChosen}</span>
              </span>
              {decision && <Icon name="check" />}
            </button>
          )
        })}
      </div>
      <div className="decision-grid" data-open={open}>
        {chats.map((chat) => {
          const last = chat.messages.at(-1)
          return (
            <section
              key={chat.id}
              id={cardId(chat.id)}
              className={`card card-${chat.id}`}
              aria-labelledby={`${uid}-${chat.id}`}
            >
              <header className="card-header">
                <ContactAvatar size="m" letter={chat.id} />
                <h2 id={`${uid}-${chat.id}`}>{chat.label}</h2>
              </header>
              <div className="card-body">
                {last && (
                  <div className="stack-small">
                    <p className="label">{t.lastMessage}</p>
                    <div className="msg msg-contact">
                      <p>{last.text}</p>
                      {onListen && <ListenButton text={last.text} onListen={onListen} />}
                    </div>
                  </div>
                )}
                <details>
                  <summary>{t.wholeConversation}</summary>
                  <ol className="messages">
                    {chat.messages.map((m) =>
                      m.from === 'player' ? (
                        <li key={m.id} className="player-row">
                          <p className="msg msg-player">
                            <span className="sr-only">{chatText.you}: </span>
                            {m.text}
                          </p>
                        </li>
                      ) : (
                        <li key={m.id} className="msg msg-contact">
                          <p>
                            <span className="sr-only">{chat.label}: </span>
                            {m.text}
                          </p>
                        </li>
                      ),
                    )}
                  </ol>
                </details>
              </div>
              <fieldset className="decide">
                <legend>{t.whatToDo(chat.label)}</legend>
                <div className="options">
                  {choices.map((choice) => {
                    const chosen = decisions[chat.id] === choice
                    return (
                      <label key={choice} className="option">
                        <input
                          type="radio"
                          name={`${uid}-${chat.id}`}
                          value={choice}
                          checked={chosen}
                          onChange={() => onDecide(chat.id, choice)}
                        />
                        <Icon name={chosen ? 'check' : choice} />
                        {choice === 'help' ? t.help : t.block}
                      </label>
                    )
                  })}
                </div>
              </fieldset>
            </section>
          )
        })}
      </div>
      <div className="confirm">
        <button
          type="button"
          className="btn btn-primary btn-large"
          aria-disabled={missing.length > 0 || undefined}
          aria-describedby={missingHint ? `${uid}-missing` : undefined}
          onClick={() => missing.length === 0 && onConfirm()}
        >
          {t.confirm}
        </button>
        {missingHint && (
          <p className="hint" id={`${uid}-missing`}>
            {missingHint}
          </p>
        )}
      </div>
    </main>
  )
}
