import { describe, expect, test } from "bun:test"
import {
  SCREEN_READ_RETRIES,
  SCREEN_TIMEOUT_MS,
  createPairingState,
  pairingEffectFailed,
  transitionPairing,
  viewPairingPage,
  type PairingEffect,
  type PairingEvent,
  type PairingState,
} from "./machine"

// Folds the events in order, keeping every effect the machine asked for.
const replay = (events: readonly PairingEvent[], state: PairingState = createPairingState()) =>
  events.reduce<{ state: PairingState; effects: readonly PairingEffect[] }>(
    (last, event) => {
      const next = transitionPairing(last.state, event)

      return { state: next.state, effects: [...last.effects, ...next.effects] }
    },
    { state, effects: [] },
  )

const step = (state: PairingState, event: PairingEvent) => transitionPairing(state, event)

// Fails every read of the setting, and ends every wait between them, until the machine stops reading it.
const failReads = (state: PairingState) =>
  Array.from({ length: (SCREEN_READ_RETRIES + 1) * 2 }).reduce<{
    state: PairingState
    effects: readonly PairingEffect[]
  }>(
    (last) => {
      const current = last.state.screen

      if (current.status !== "loading") return last

      const attempt = current.attempt

      const event: PairingEvent =
        current.step === "reading" ? { type: "screen.read.failed", attempt } : { type: "wait.ended", attempt }

      const next = step(last.state, event)

      return { state: next.state, effects: [...last.effects, ...next.effects] }
    },
    { state, effects: [] },
  )

// Main generation 1 is active; the first read is attempt 1.
const started = replay([{ type: "main.changed", main: { status: "active", generation: 1 } }]).state

const setScreen = (generation: number, attempt: number, enabled: boolean): PairingEffect => ({
  type: "set-screen",
  generation,
  attempt,
  enabled,
  timeoutMs: SCREEN_TIMEOUT_MS,
})

describe("the display sleep setting", () => {
  test("starting reads the setting through the active generation, and main going away hides it", () => {
    expect(started.screen).toEqual({ status: "loading", generation: 1, attempt: 1, step: "reading", failures: 0 })
    expect(
      step(createPairingState(), { type: "main.changed", main: { status: "active", generation: 1 } }).effects,
    ).toEqual([{ type: "read-screen", generation: 1, attempt: 1, timeoutMs: SCREEN_TIMEOUT_MS }])
    expect(viewPairingPage(started)).toMatchObject({ mainActive: true, screenDisabled: true })

    const inactive = step(started, { type: "main.changed", main: { status: "inactive" } })

    expect(inactive.effects).toEqual([{ type: "abort", attempt: 1 }])
    expect(viewPairingPage(inactive.state).mainActive).toBe(false)
  })

  test("reads that give up offer Try again and keep the switch enabled", () => {
    const exhausted = failReads(started)

    expect(exhausted.effects.flatMap((effect) => (effect.type === "wait" ? [effect.delayMs] : []))).toEqual([
      1_000, 2_000, 4_000,
    ])
    expect(exhausted.effects.filter((effect) => effect.type === "read-screen")).toHaveLength(SCREEN_READ_RETRIES)
    expect(exhausted.state.screen).toEqual({ status: "failed", generation: 1, previous: undefined })
    // The query kept the switch disabled on its error, with "Try again" under it and no way to.
    expect(viewPairingPage(exhausted.state)).toMatchObject({
      screenError: true,
      screenDisabled: false,
      screenChecked: false,
    })

    // "Try again" reads the setting afresh, with its own retries.
    const retried = step(exhausted.state, { type: "screen.retry" })
    const read = exhausted.state.issued + 1

    expect(retried.effects).toEqual([
      { type: "read-screen", generation: 1, attempt: read, timeoutMs: SCREEN_TIMEOUT_MS },
    ])
    expect(retried.state.screen).toEqual({
      status: "loading",
      generation: 1,
      attempt: read,
      step: "reading",
      failures: 0,
    })
    expect(viewPairingPage(retried.state)).toMatchObject({ screenError: false, screenDisabled: true })
    expect(step(retried.state, { type: "screen.retry" }).state).toBe(retried.state)
    expect(step(retried.state, { type: "screen.read.succeeded", attempt: read, enabled: true }).state.screen).toEqual({
      status: "ready",
      generation: 1,
      enabled: true,
    })

    const toggled = step(exhausted.state, { type: "screen.toggled", enabled: true })
    const attempt = exhausted.state.issued + 1

    expect(toggled.effects).toEqual([setScreen(1, attempt, true)])
    expect(viewPairingPage(toggled.state)).toMatchObject({
      screenError: false,
      screenDisabled: true,
      screenChecked: true,
    })
    // A second flip while the change runs waits for it.
    expect(step(toggled.state, { type: "screen.toggled", enabled: false }).state).toBe(toggled.state)

    const on = step(toggled.state, { type: "screen.change.succeeded", attempt })

    expect(on.state.screen).toEqual({ status: "ready", generation: 1, enabled: true })
    expect(on.effects).toEqual([{ type: "abort", attempt }])
  })

  test("a change that finishes after main restarts never writes into the new generation, and errors do not carry over", () => {
    const changing = replay(
      [
        { type: "screen.read.succeeded", attempt: 1, enabled: false },
        { type: "screen.toggled", enabled: true },
      ],
      started,
    )

    expect(changing.effects).toContainEqual(setScreen(1, 2, true))

    const restarted = step(changing.state, { type: "main.changed", main: { status: "active", generation: 2 } })

    expect(restarted.effects).toContainEqual({ type: "abort", attempt: 2 })
    expect(restarted.effects).toContainEqual({
      type: "read-screen",
      generation: 2,
      attempt: 3,
      timeoutMs: SCREEN_TIMEOUT_MS,
    })

    const read = step(restarted.state, { type: "screen.read.succeeded", attempt: 3, enabled: false }).state

    expect(read.screen).toEqual({ status: "ready", generation: 2, enabled: false })
    // The old generation's change answers late; the query wrote it under generation 2's key.
    expect(step(read, { type: "screen.change.succeeded", attempt: 2 }).state).toBe(read)
    expect(step(read, { type: "screen.change.failed", attempt: 2 }).state).toBe(read)

    // A failure on generation 1 never shows under whatever main is next.
    const failed = step(changing.state, { type: "screen.change.failed", attempt: 2 }).state

    expect(viewPairingPage(failed).screenError).toBe(true)
    ;([{ status: "pending" }, { status: "inactive" }, { status: "active", generation: 2 }] as const).forEach((main) => {
      expect(viewPairingPage(step(failed, { type: "main.changed", main }).state).screenError).toBe(false)
    })
  })

  test("a failed change shows the setting it left and allows another try", () => {
    const on = replay([{ type: "screen.read.succeeded", attempt: 1, enabled: true }], started).state

    // Flipping to the value it already has changes nothing.
    expect(step(on, { type: "screen.toggled", enabled: true }).state).toBe(on)

    const toggled = step(on, { type: "screen.toggled", enabled: false }).state

    expect(viewPairingPage(toggled)).toMatchObject({ screenChecked: false, screenDisabled: true, screenError: false })

    const failed = step(toggled, { type: "screen.change.failed", attempt: 2 }).state

    expect(viewPairingPage(failed)).toMatchObject({ screenChecked: true, screenDisabled: false, screenError: true })
    expect(step(failed, { type: "screen.toggled", enabled: false }).effects).toEqual([setScreen(1, 3, false)])
  })

  test("answers for another attempt change nothing, and disposing ends the running request", () => {
    const waiting = step(started, { type: "screen.read.failed", attempt: 1 })

    expect(waiting.effects).toEqual([
      { type: "abort", attempt: 1 },
      { type: "wait", attempt: 2, delayMs: 1_000 },
    ])
    expect(step(waiting.state, { type: "wait.ended", attempt: 1 }).state).toBe(waiting.state)
    expect(step(waiting.state, { type: "screen.read.succeeded", attempt: 1, enabled: true }).state).toBe(waiting.state)
    expect(step(started, { type: "screen.read.succeeded", attempt: 2, enabled: true }).state).toBe(started)
    expect(step(started, { type: "screen.change.succeeded", attempt: 1 }).state).toBe(started)
    expect(step(started, { type: "screen.toggled", enabled: true }).state).toBe(started)

    const reading = step(waiting.state, { type: "wait.ended", attempt: 2 })

    expect(reading.effects).toEqual([
      { type: "abort", attempt: 2 },
      { type: "read-screen", generation: 1, attempt: 3, timeoutMs: SCREEN_TIMEOUT_MS },
    ])

    const disposed = step(reading.state, { type: "disposed" })

    expect(disposed.effects).toEqual([{ type: "abort", attempt: 3 }])
    expect(step(disposed.state, { type: "screen.read.succeeded", attempt: 3, enabled: true }).state).toBe(
      disposed.state,
    )
  })

  test("a request that throws before it answers ends its phase", () => {
    expect(pairingEffectFailed(setScreen(1, 3, true))).toEqual({ type: "screen.change.failed", attempt: 3 })
    expect(
      pairingEffectFailed({ type: "read-screen", generation: 1, attempt: 2, timeoutMs: SCREEN_TIMEOUT_MS }),
    ).toEqual({ type: "screen.read.failed", attempt: 2 })
    expect(pairingEffectFailed({ type: "wait", attempt: 4, delayMs: 1_000 })).toEqual({
      type: "wait.ended",
      attempt: 4,
    })
    expect(pairingEffectFailed({ type: "abort", attempt: 4 })).toBeUndefined()
  })
})
