import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { levels } from '../content'
import { askBoth, finishLevel } from './client'

const aws = vi.hoisted(() => ({
  outputs: undefined as object | undefined,
  configure: vi.fn(),
  generateClient: vi.fn(),
  query: vi.fn(),
  mutation: vi.fn(),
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
  aws.generateClient.mockReset().mockReturnValue({ queries: { askBoth: aws.query }, mutations: { finishLevel: aws.mutation } })
  aws.query.mockReset()
  aws.mutation.mockReset()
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
