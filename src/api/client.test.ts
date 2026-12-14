import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { levels } from '../content'
import { askBoth, finishLevel } from './client'

const aws = vi.hoisted(() => ({
  outputs: undefined as object | undefined,
  configure: vi.fn(),
  generateClient: vi.fn(),
  query: vi.fn(),
  mutation: vi.fn(),
  speech: vi.fn(),
}))

// Only AWS is replaced: the configuration file, which is not in the repository, and the Amplify client.
vi.mock('./outputs', () => ({
  get outputs() {
    return aws.outputs
  },
}))
vi.mock('aws-amplify', () => ({ Amplify: { configure: aws.configure } }))
vi.mock('aws-amplify/data', () => ({ generateClient: aws.generateClient }))

const [level] = levels
const question = '¿Cómo se llama la señora del kiosco?'
const replies = { grandson: 'Ni idea, abue.', scammer: '¡Marta, abue!' }
const prepared = { status: 'answered', ...level.fallbacks }
const warn = vi.fn()

beforeEach(() => {
  aws.outputs = {}
  aws.configure.mockReset()
  aws.generateClient.mockReset().mockReturnValue({ queries: { askBoth: aws.query, speak: aws.speech }, mutations: { finishLevel: aws.mutation } })
  aws.query.mockReset()
  aws.mutation.mockReset()
  aws.speech.mockReset()
  warn.mockReset()
  vi.spyOn(console, 'warn').mockImplementation(warn)
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.useRealTimers()
})

const backendSays = (data: object | null, errors?: object[]) => aws.query.mockResolvedValue({ data, errors })

// A prepared answer must leave a trace, or a broken backend looks like it works.
function expectWarning(reason: string) {
  expect(warn).toHaveBeenCalledTimes(1)
  const written = warn.mock.calls.join(' ')
  expect(written).toContain(reason)
  expect(written).not.toContain(question)
}

describe('askBoth', () => {
  test('sends the level and the question, and returns both answers', async () => {
    backendSays({ status: 'answered', ...replies, usedFallback: false })

    expect(await askBoth(level, question)).toEqual({ status: 'answered', ...replies })
    expect(aws.query).toHaveBeenCalledWith({ levelId: 'level1', question })
    expect(warn).not.toHaveBeenCalled()
  })

  // With another mode or no configuration every player would silently get the prepared answers.
  test('calls the backend as a guest, with the configuration of the app', async () => {
    aws.outputs = { version: '1.4' }
    backendSays({ status: 'answered', ...replies, usedFallback: false })

    await askBoth(level, question)

    expect(aws.configure).toHaveBeenCalledWith(aws.outputs)
    expect(aws.generateClient).toHaveBeenCalledWith({ authMode: 'identityPool' })
  })

  test('passes a rejection through', async () => {
    backendSays({ status: 'rejected' })

    expect(await askBoth(level, question)).toEqual({ status: 'rejected' })
    expect(warn).not.toHaveBeenCalled()
  })

  test('warns when the backend used a prepared answer', async () => {
    backendSays({ status: 'answered', ...replies, usedFallback: true })

    expect(await askBoth(level, question)).toEqual({ status: 'answered', ...replies })
    expectWarning('the backend used a prepared answer')
  })

  test('uses the prepared answers when the request fails', async () => {
    aws.query.mockRejectedValue(new TypeError(`Failed to fetch ${question}`))

    expect(await askBoth(level, question)).toEqual(prepared)
    expectWarning('TypeError')
  })

  test.each([undefined, null])('uses the prepared answers when the request rejects with %s', async (reason) => {
    aws.query.mockRejectedValue(reason)

    expect(await askBoth(level, question)).toEqual(prepared)
    expectWarning('unknown')
  })

  test('uses the prepared answers when the backend returns errors', async () => {
    backendSays(null, [{ errorType: 'Lambda:Unhandled', message: `failed on ${question}` }])

    expect(await askBoth(level, question)).toEqual(prepared)
    expectWarning('Lambda:Unhandled')
  })

  // What Amplify really returns offline, once it has the guest credentials.
  test('blames the network for an error without a type', async () => {
    backendSays(null, [{ message: 'A network error has occurred.' }])

    expect(await askBoth(level, question)).toEqual(prepared)
    expectWarning('likely the network')
  })

  test.each([
    ['nothing', null],
    ['one answer missing', { status: 'answered', grandson: 'Hola' }],
    ['an unknown status', { status: 'maybe', ...replies }],
  ])('uses the prepared answers when the backend sends %s', async (_name, data) => {
    backendSays(data)

    expect(await askBoth(level, question)).toEqual(prepared)
    expectWarning('unexpected answer')
  })

  test('uses the prepared answers after 22 seconds without a reply', async () => {
    vi.useFakeTimers()
    aws.query.mockReturnValue(new Promise(() => {}))
    let result: unknown

    void askBoth(level, question).then((value) => (result = value))
    await vi.advanceTimersByTimeAsync(21_999)
    expect(result).toBeUndefined()
    await vi.advanceTimersByTimeAsync(1)

    expect(result).toEqual(prepared)
    expectWarning('timed out')
  })

  test('without a backend configuration it answers without calling anything', async () => {
    aws.outputs = undefined

    expect(await askBoth(level, question)).toEqual(prepared)
    expect(aws.query).not.toHaveBeenCalled()
    expectWarning('no backend configuration')
  })
})

const counted = (plays: number, fellForIt: number) => aws.mutation.mockResolvedValue({ data: { plays, fellForIt } })

// No figure must leave a trace of why, and never of what the player did.
function expectNoFigureBecause(reason: string) {
  expect(warn).toHaveBeenCalledTimes(1)
  const written = warn.mock.calls.join(' ')
  expect(written).toContain('finishLevel: no figure')
  expect(written).toContain(reason)
  expect(written).not.toContain('level1')
  expect(written).not.toContain('moneyLost')
}

describe('finishLevel', () => {
  test('sends the level and the ending, as a guest', async () => {
    counted(10, 3)

    await finishLevel('level1', 'moneyLost')

    expect(aws.mutation).toHaveBeenCalledWith({ levelId: 'level1', ending: 'moneyLost' })
    expect(aws.generateClient).toHaveBeenCalledWith({ authMode: 'identityPool' })
  })

  test.each([
    [9, 9, undefined],
    [10, 3, 30],
    [12, 5, 42],
    [10, 10, 100],
    [10, 0, 0],
  ])('%i plays, %i who fell: %s', async (plays, fellForIt, percent) => {
    counted(plays, fellForIt)

    expect(await finishLevel('level1', 'win')).toBe(percent)
    expect(warn).not.toHaveBeenCalled()
  })

  test('returns no figure when the backend returns errors', async () => {
    aws.mutation.mockResolvedValue({ data: null, errors: [{ errorType: 'Lambda:Unhandled', message: 'failed for level1 moneyLost' }] })

    expect(await finishLevel('level1', 'moneyLost')).toBeUndefined()
    expectNoFigureBecause('Lambda:Unhandled')
  })

  // What Amplify really returns offline, once it has the guest credentials.
  test('blames the network for an error without a type', async () => {
    aws.mutation.mockResolvedValue({ data: null, errors: [{ message: 'A network error has occurred.' }] })

    expect(await finishLevel('level1', 'moneyLost')).toBeUndefined()
    expectNoFigureBecause('likely the network')
  })

  test('returns no figure when the request fails', async () => {
    aws.mutation.mockRejectedValue(new TypeError('Failed to fetch level1'))

    expect(await finishLevel('level1', 'moneyLost')).toBeUndefined()
    expectNoFigureBecause('TypeError')
  })

  test.each([undefined, null])('returns no figure when the request rejects with %s', async (reason) => {
    aws.mutation.mockRejectedValue(reason)

    expect(await finishLevel('level1', 'moneyLost')).toBeUndefined()
    expectNoFigureBecause('unknown')
  })

  test('returns no figure when the backend sends nothing', async () => {
    aws.mutation.mockResolvedValue({ data: null })

    expect(await finishLevel('level1', 'moneyLost')).toBeUndefined()
    expectNoFigureBecause('unexpected answer')
  })

  test('returns no figure after 12 seconds without a reply', async () => {
    vi.useFakeTimers()
    aws.mutation.mockReturnValue(new Promise(() => {}))
    let settled = false

    void finishLevel('level1', 'moneyLost').then(() => (settled = true))
    await vi.advanceTimersByTimeAsync(11_999)
    expect(settled).toBe(false)
    await vi.advanceTimersByTimeAsync(1)

    expect(settled).toBe(true)
    expectNoFigureBecause('timed out')
  })

  test('without a backend configuration it returns no figure, calls nothing and does not warn', async () => {
    aws.outputs = undefined

    expect(await finishLevel('level1', 'moneyLost')).toBeUndefined()
    expect(aws.mutation).not.toHaveBeenCalled()
    expect(warn).not.toHaveBeenCalled()
  })
})

let messages = 0
const newMessage = () => `Abue, soy Tomi. ${++messages}`
const read = () => aws.speech.mockResolvedValue({ data: { audioBase64: 'bXAz' } })
const audioUrl = 'data:audio/mpeg;base64,bXAz'

function expectNoAudioBecause(reason: string) {
  expect(warn).toHaveBeenCalledTimes(1)
  const written = warn.mock.calls.join(' ')
  expect(written).toContain('speak: no audio')
  expect(written).toContain(reason)
  expect(written).not.toContain('Tomi')
}

describe('speak', () => {
  // The audios and the limit reached stay in memory for the whole visit, so each test starts a new one.
  let speak: typeof import('./client').speak
  beforeEach(async () => {
    vi.resetModules()
    ;({ speak } = await import('./client'))
  })

  test('sends the text, as a guest, and returns an audio URL', async () => {
    read()
    const text = newMessage()

    expect(await speak(text)).toBe(audioUrl)
    expect(aws.speech).toHaveBeenCalledWith({ text })
    expect(aws.generateClient).toHaveBeenCalledWith({ authMode: 'identityPool' })
    expect(warn).not.toHaveBeenCalled()
  })

  test('the same text twice makes one request, also before the first one ends', async () => {
    read()
    const text = newMessage()

    expect(await Promise.all([speak(text), speak(text)])).toEqual([audioUrl, audioUrl])
    expect(await speak(text)).toBe(audioUrl)
    expect(aws.speech).toHaveBeenCalledTimes(1)
  })

  test('a text that failed is asked for again', async () => {
    aws.speech.mockRejectedValueOnce(new TypeError('Failed to fetch'))
    const text = newMessage()
    await speak(text)
    read()

    expect(await speak(text)).toBe(audioUrl)
  })

  test('returns nothing when the backend returns errors', async () => {
    aws.speech.mockResolvedValue({ data: null, errors: [{ errorType: 'Lambda:Unhandled', message: 'failed for Tomi' }] })

    expect(await speak(newMessage())).toBeUndefined()
    expectNoAudioBecause('Lambda:Unhandled')
  })

  test('returns nothing when the request fails', async () => {
    aws.speech.mockRejectedValue(new TypeError('Failed to fetch Tomi'))

    expect(await speak(newMessage())).toBeUndefined()
    expectNoAudioBecause('TypeError')
  })

  // What the function sends when the usage limit is reached.
  test('returns nothing when the backend sends no audio', async () => {
    aws.speech.mockResolvedValue({ data: { audioBase64: null } })

    expect(await speak(newMessage())).toBeUndefined()
    expectNoAudioBecause('the backend sent none')
  })

  test('once the limit is reached, no other text is asked for', async () => {
    aws.speech.mockResolvedValue({ data: { audioBase64: null } })
    await speak(newMessage())
    warn.mockReset()

    expect(await speak(newMessage())).toBeUndefined()
    expect(await speak(newMessage())).toBeUndefined()

    expect(aws.speech).toHaveBeenCalledTimes(1)
    expect(warn).not.toHaveBeenCalled()
  })

  test('a text heard before the limit was reached still plays', async () => {
    read()
    const heard = newMessage()
    await speak(heard)
    aws.speech.mockResolvedValue({ data: { audioBase64: null } })
    await speak(newMessage())

    expect(await speak(heard)).toBe(audioUrl)
    expect(aws.speech).toHaveBeenCalledTimes(2)
  })

  test.each([
    ['a request that fails', () => aws.speech.mockRejectedValueOnce(new TypeError('Failed to fetch'))],
    ['an error of the backend', () => aws.speech.mockResolvedValueOnce({ data: null, errors: [{ errorType: 'Lambda:Unhandled' }] })],
  ])('%s is not taken for the limit: the next text is asked for', async (_name, fail) => {
    fail()
    await speak(newMessage())
    read()

    expect(await speak(newMessage())).toBe(audioUrl)
  })

  test('returns nothing after 12 seconds without a reply', async () => {
    vi.useFakeTimers()
    aws.speech.mockReturnValue(new Promise(() => {}))
    let settled = false

    void speak(newMessage()).then(() => (settled = true))
    await vi.advanceTimersByTimeAsync(11_999)
    expect(settled).toBe(false)
    await vi.advanceTimersByTimeAsync(1)

    expect(settled).toBe(true)
    expectNoAudioBecause('timed out')
  })

  // The backend charges the text when it starts, so asking again after a late reply would charge it twice.
  test('a reply that comes after the wait is kept: the next call takes it, with no second request', async () => {
    vi.useFakeTimers()
    let arrive: (reply: object) => void = () => {}
    aws.speech.mockReturnValue(new Promise((resolve) => (arrive = resolve)))
    const text = newMessage()
    const first = speak(text)
    await vi.advanceTimersByTimeAsync(12_000)
    expect(await first).toBeUndefined()

    const second = speak(text)
    arrive({ data: { audioBase64: 'bXAz' } })

    expect(await second).toBe(audioUrl)
    expect(await speak(text)).toBe(audioUrl)
    expect(aws.speech).toHaveBeenCalledTimes(1)
  })

  test('a request that never answers is dropped after a minute, so the text can be asked for again', async () => {
    vi.useFakeTimers()
    aws.speech.mockReturnValueOnce(new Promise(() => {}))
    const text = newMessage()
    void speak(text)
    await vi.advanceTimersByTimeAsync(59_999)
    read()
    expect(aws.speech).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(1)

    expect(await speak(text)).toBe(audioUrl)
    expect(aws.speech).toHaveBeenCalledTimes(2)
    expect(warn.mock.calls.join(' ')).toContain('no reply in a minute')
    expect(warn.mock.calls.join(' ')).not.toContain('Tomi')
  })

  test('without a backend configuration it returns nothing, calls nothing and does not warn', async () => {
    aws.outputs = undefined

    expect(await speak(newMessage())).toBeUndefined()
    expect(aws.speech).not.toHaveBeenCalled()
    expect(warn).not.toHaveBeenCalled()
  })
})
