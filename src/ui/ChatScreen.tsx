import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import type { ChatMessage, ChatView, ContactId, FreeQuestionStatus, Player, QuestionOption } from '../game/types'
import { ContactAvatar, PlayerAvatar } from './avatars'
import { Icon } from './icons'
import { ListenButton } from './ListenButton'
import { chatText as t, levelOf, notices, statusBarTimes } from './text'
import { useTitleFocus } from './useTitleFocus'
import './messages.css'
import './tabs.css'
import './ChatScreen.css'

type Props = {
  levelNumber: number
  totalLevels: number
  title: string
  player: Player
  chats: [ChatView, ChatView]
  questions: QuestionOption[]
  questionsLeft: number
  freeQuestion: FreeQuestionStatus
  freeQuestionNotice?: string
  onAsk: (questionId: string) => void
  onAskFree?: (text: string) => void // without it, there is no free question
  onReady: () => void
  onListen?: (text: string) => Promise<string | undefined> // without it, no "Escuchar"
}

const SENT_MS = 600 // "Enviado" shows this long before the typing starts
const TYPING_MS = 1400 // the same for both numbers, always
const SLOW_MS = 6000
const TABS_QUERY = '(max-width: 68.74rem)' // keep in step with ChatScreen.css

// The state already holds every answer; the screen reveals them one by one, in both chats at once,
// so the player sees each message arrive. Both chats always have the same number of messages.
function useReveal(messages: ChatMessage[], waitingForAI: boolean) {
  const [revealed, setRevealed] = useState(() => (messages.some((m) => m.from === 'player') ? messages.length : 0))
  // Typing belongs to the message it follows, so a taken-out message (a rejected free question)
  // cannot pass it on to the next one.
  const [typingAfter, setTypingAfter] = useState<string>()
  const [slowAfter, setSlowAfter] = useState<string>()
  const typingSince = useRef(0)

  // Taken-out messages stop counting; the player's own show at once.
  let shown = Math.min(revealed, messages.length)
  while (messages[shown]?.from === 'player') shown++
  const next = messages[shown]
  const previous = messages[shown - 1]
  const after = previous?.id ?? 'start'
  const typing = typingAfter === after && (next !== undefined || waitingForAI)
  const slow = typing && waitingForAI && slowAfter === after

  useEffect(() => {
    if (!next && !waitingForAI) return
    if (!typing) {
      const id = setTimeout(
        () => {
          typingSince.current = Date.now()
          setTypingAfter(after)
        },
        previous?.from === 'player' ? SENT_MS : 0,
      )
      return () => clearTimeout(id)
    }
    if (!next) return
    // An AI answer that took long already had its typing time, so it shows at once.
    const id = setTimeout(
      () => {
        typingSince.current = Date.now()
        setRevealed(shown + 1)
        setTypingAfter(next.id)
      },
      Math.max(0, TYPING_MS - (Date.now() - typingSince.current)),
    )
    return () => clearTimeout(id)
  }, [shown, next, previous, after, typing, waitingForAI])

  useEffect(() => {
    if (!typing || !waitingForAI) return
    const id = setTimeout(() => setSlowAfter(after), SLOW_MS)
    return () => clearTimeout(id)
  }, [typing, waitingForAI, after])

  return { shown, typing, slow, busy: typing || shown < messages.length || waitingForAI }
}

export function ChatScreen({
  levelNumber,
  totalLevels,
  title,
  player,
  chats,
  questions,
  questionsLeft,
  freeQuestion,
  freeQuestionNotice,
  onAsk,
  onAskFree,
  onReady,
  onListen,
}: Props) {
  const uid = useId()
  const titleRef = useTitleFocus()
  const { shown, typing, slow, busy } = useReveal(chats[0].messages, chats[0].isTyping)
  const [open, setOpen] = useState<ContactId>('A')
  const [seenByClosed, setSeenByClosed] = useState(shown)
  const [draft, setDraft] = useState('')
  const [questionsOpen, setQuestionsOpen] = useState(false)
  const [reminderOpen, setReminderOpen] = useState(false)
  const [reminded, setReminded] = useState(false)
  const lists = useRef<Partial<Record<ContactId, HTMLOListElement | null>>>({})
  const panelTitle = useRef<HTMLHeadingElement>(null) // the side panel's, not the dialog's
  const questionsDialog = useRef<HTMLDialogElement>(null)
  const reminderDialog = useRef<HTMLDialogElement>(null)
  const freeInputs = useRef<{ aside?: HTMLTextAreaElement | null; dialog?: HTMLTextAreaElement | null }>({})
  const [freeFocus, setFreeFocus] = useState(0) // each bump moves the focus to the free question box

  // Sending closes the questions dialog on a phone, so both answers can be seen arriving.
  // A rejected question goes back to its box, with the notice, where the player wrote it.
  const [previousFree, setPreviousFree] = useState(freeQuestion)
  if (previousFree !== freeQuestion) {
    setPreviousFree(freeQuestion)
    if (freeQuestion === 'waiting') setQuestionsOpen(false)
    if (previousFree === 'waiting' && freeQuestion === 'available') {
      if (matchMedia(TABS_QUERY).matches) setQuestionsOpen(true)
      setFreeFocus((count) => count + 1)
    }
  }

  const closed = chats.find((chat) => chat.id !== open)!
  const unread = closed.messages.slice(seenByClosed, shown).some((m) => m.from === 'contact')
  const time = statusBarTimes[levelNumber - 1]
  const tabId = (id: ContactId) => `${uid}-tab-${id}`
  const chatId = (id: ContactId) => `${uid}-chat-${id}`

  useEffect(() => {
    const behavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
    for (const [id, list] of Object.entries(lists.current)) {
      if (!list) continue
      // Inside a phone only the list scrolls; on a short screen the page does.
      if (list.scrollHeight > list.clientHeight) list.scrollTo({ top: list.scrollHeight, behavior })
      else if (id === open && getComputedStyle(list).overflowY === 'visible')
        list.lastElementChild?.scrollIntoView({ block: 'end', behavior })
    }
  }, [shown, typing, slow, open])

  useEffect(() => {
    const dialog = questionsDialog.current
    if (!dialog) return
    if (questionsOpen && !dialog.open) dialog.showModal()
    if (!questionsOpen && dialog.open) dialog.close()
  }, [questionsOpen])

  useEffect(() => {
    const dialog = reminderDialog.current
    if (reminderOpen && dialog && !dialog.open) dialog.showModal()
    if (!reminderOpen && dialog?.open) dialog.close()
  }, [reminderOpen])

  // After the dialog effects: a box behind the reminder cannot take the focus.
  useEffect(() => {
    if (freeFocus || freeQuestionNotice)
      (questionsDialog.current?.open ? freeInputs.current.dialog : freeInputs.current.aside)?.focus()
  }, [freeFocus, freeQuestionNotice])

  // On a computer, the free question form and the list of questions leave the side panel once used,
  // and take the focus with them. After the effects above: on a phone, closing the dialog gives it back.
  // Safari does not focus a clicked button, so a mouse click can get here too, with nothing to see.
  useEffect(() => {
    if (document.activeElement === document.body) panelTitle.current?.focus({ preventScroll: true })
  }, [freeQuestion, questionsLeft])

  function switchTo(id: ContactId) {
    if (id === open) return
    setOpen(id)
    setSeenByClosed(shown)
  }

  function onTabKey(event: KeyboardEvent) {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    const other = open === 'A' ? 'B' : 'A'
    switchTo(other)
    document.getElementById(tabId(other))?.focus()
  }

  function ask(questionId: string) {
    setQuestionsOpen(false)
    onAsk(questionId)
  }

  function sendFree(event: FormEvent) {
    event.preventDefault()
    if (!busy) onAskFree?.(draft)
  }

  function goDecide() {
    if (busy) return
    if (onAskFree && freeQuestion === 'available' && !reminded) {
      setReminded(true)
      setReminderOpen(true)
      return
    }
    setQuestionsOpen(false)
    onReady()
  }

  function askOwnQuestion() {
    setReminderOpen(false)
    if (matchMedia(TABS_QUERY).matches) setQuestionsOpen(true)
    setFreeFocus((count) => count + 1)
  }

  const statusBar = (className = '') => (
    <div className={`status-bar ${className}`} aria-hidden="true">
      <span>{time}</span>
      <span className="status-icons">
        <Icon name="signal" />
        <Icon name="battery" />
      </span>
    </div>
  )

  const questionsLeftLine =
    questionsLeft > 0 ? (
      <p className="questions-left">{t.questionsLeft(questionsLeft)}</p>
    ) : (
      <p className="state questions-left">
        <Icon name="check" />
        {t.noQuestionsLeft}
      </p>
    )

  const panel = (where: 'aside' | 'dialog') => {
    const id = (name: string) => `${uid}-${where}-${name}`
    return (
      <>
        <h2 id={id('title')} ref={where === 'aside' ? panelTitle : undefined} tabIndex={-1}>
          {t.askBoth}
        </h2>
        {questionsLeftLine}
        {questionsLeft > 0 && (
          <ul className="questions">
            {questions.map((q) => (
              <li key={q.id}>
                <button
                  type="button"
                  className="question"
                  aria-disabled={q.asked || busy || undefined}
                  onClick={() => !q.asked && !busy && ask(q.id)}
                >
                  <span>{q.text}</span>
                  {q.asked && (
                    <span className="asked">
                      <Icon name="check" />
                      {t.asked}
                    </span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        )}
        {onAskFree &&
          (freeQuestion === 'available' ? (
            <form className="free" noValidate onSubmit={sendFree}>
              <h3>{t.ownQuestion}</h3>
              <p className="hint">{t.ownQuestionHint}</p>
              <label htmlFor={id('free')}>{t.ownQuestionLabel}</label>
              <textarea
                id={id('free')}
                ref={(el) => {
                  freeInputs.current[where] = el
                }}
                maxLength={140}
                rows={2}
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                aria-describedby={freeQuestionNotice ? id('notice') : undefined}
              />
              {freeQuestionNotice && (
                <p className="notice-error" id={id('notice')} role="alert">
                  <Icon name="info" />
                  {freeQuestionNotice}
                </p>
              )}
              <div className="row">
                <span className="counter">{t.characters(draft.length)}</span>
                <button type="submit" className="btn btn-secondary" aria-disabled={busy || undefined}>
                  {t.sendToBoth}
                </button>
              </div>
            </form>
          ) : (
            <div className="free">
              <h3>{t.ownQuestion}</h3>
              <p className="state" role="status">
                <Icon name={freeQuestion === 'waiting' ? 'clock' : 'check'} />
                {freeQuestion === 'waiting' ? t.waitingAnswers : notices.freeQuestionUsed}
              </p>
            </div>
          ))}
        <button
          type="button"
          className="btn btn-primary btn-wide"
          aria-disabled={busy || undefined}
          aria-describedby={busy ? id('wait') : undefined}
          onClick={goDecide}
        >
          {t.goDecide}
        </button>
        {busy && (
          <p className="hint" id={id('wait')}>
            {t.waitForTyping}
          </p>
        )}
      </>
    )
  }

  return (
    <main className="sheet sheet-wide chat-sheet">
      <header className="chat-top">
        <div className="stack-small">
          <p className="level-label">{levelOf(levelNumber, totalLevels)}</p>
          <h1 ref={titleRef} tabIndex={-1}>
            {title}
          </h1>
        </div>
        <p className="me">
          <PlayerAvatar player={player} size="s" />
          {player}
        </p>
      </header>

      <div className="stage" data-open={open}>
        {statusBar('status-bar-mobile')}
        <div className="tabs" role="tablist" aria-label={t.conversations} onKeyDown={onTabKey}>
          {chats.map((chat) => (
            <button
              key={chat.id}
              type="button"
              role="tab"
              id={tabId(chat.id)}
              className="tab"
              aria-selected={open === chat.id}
              aria-controls={chatId(chat.id)}
              tabIndex={open === chat.id ? 0 : -1}
              onClick={() => switchTo(chat.id)}
            >
              <ContactAvatar size="xs" />
              <span className="tab-text">
                <span className="tab-name">{chat.label}</span>
                <span className="tab-status">{t.online}</span>
              </span>
              {unread && open !== chat.id && <span className="new-badge">{t.new}</span>}
            </button>
          ))}
        </div>

        {chats.map((chat) => {
          const visible = chat.messages.slice(0, shown)
          const lastPlayer = visible.findLastIndex((m) => m.from === 'player')
          const sent = visible.at(-1)?.from === 'player' && !typing
          return (
            <section
              key={chat.id}
              id={chatId(chat.id)}
              className={`chat chat-${chat.id}`}
              aria-label={t.conversationWith(chat.label)}
            >
              {statusBar()}
              <header className="chat-header">
                <ContactAvatar size="m" />
                <div>
                  <h2>{chat.label}</h2>
                  <p>{t.online}</p>
                </div>
              </header>
              <ol
                className="messages"
                aria-live="polite"
                ref={(el) => {
                  lists.current[chat.id] = el
                }}
              >
                {visible.map((m, index) =>
                  m.from === 'player' ? (
                    <li key={m.id} className="player-row">
                      <p className="msg msg-player">
                        <span className="sr-only">{t.you}: </span>
                        {m.text}
                      </p>
                      {index === lastPlayer && (
                        <p className="msg-status" aria-hidden="true">
                          <Icon name={sent ? 'check' : 'doubleCheck'} />
                          {sent ? t.sent : t.read}
                        </p>
                      )}
                    </li>
                  ) : (
                    <li key={m.id} className="msg msg-contact">
                      <p>
                        <span className="sr-only">{chat.label}: </span>
                        {m.text}
                      </p>
                      {onListen && <ListenButton text={m.text} onListen={onListen} />}
                    </li>
                  ),
                )}
              </ol>
              {typing && (
                <p className="typing" aria-hidden="true">
                  {t.typing(chat.label)}
                  <span className="dots">
                    <span>.</span>
                    <span>.</span>
                    <span>.</span>
                  </span>
                </p>
              )}
              {slow && <p className="slow">{t.slow}</p>}
              <span className="home-indicator" aria-hidden="true" />
            </section>
          )
        })}

        <aside className="panel panel-aside" aria-labelledby={`${uid}-aside-title`}>
          {panel('aside')}
        </aside>

        <div className="action-bar">
          {questionsLeftLine}
          <button type="button" className="btn btn-secondary" onClick={() => setQuestionsOpen(true)}>
            <Icon name="question" />
            {t.ask}
          </button>
          <button type="button" className="btn btn-primary" aria-disabled={busy || undefined} onClick={goDecide}>
            {t.goDecide}
          </button>
        </div>
      </div>

      <dialog ref={questionsDialog} aria-label={t.questions} onClose={() => setQuestionsOpen(false)}>
        <div className="dialog-bar">
          <button type="button" className="btn btn-secondary" onClick={() => setQuestionsOpen(false)}>
            {t.close}
          </button>
        </div>
        {questionsOpen && <div className="panel">{panel('dialog')}</div>}
      </dialog>

      {onAskFree && (
        <dialog ref={reminderDialog} aria-labelledby={`${uid}-reminder`} onClose={() => setReminderOpen(false)}>
          <div className="stack">
            <h2 id={`${uid}-reminder`}>{t.reminderTitle}</h2>
            <p className="text-large">{t.reminderText}</p>
            <div className="actions">
              <button type="button" className="btn btn-primary" onClick={askOwnQuestion}>
                {t.reminderAsk}
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setReminderOpen(false)
                  onReady()
                }}
              >
                {t.reminderDecide}
              </button>
            </div>
          </div>
        </dialog>
      )}
    </main>
  )
}
