import { describe, expect, test } from "bun:test"
import {
  createPairingMainState,
  selectBlocker,
  transitionPairingMain,
  type PairingMainEffect,
  type PairingMainEvent,
  type PairingMainState,
} from "./main-machine"

function replay(state: PairingMainState, events: readonly PairingMainEvent[]) {
  return events.reduce<{ state: PairingMainState; effects: PairingMainEffect[] }>(
    (result, event) => {
      const next = transitionPairingMain(result.state, event)

      return { state: next.state, effects: [...result.effects, ...next.effects] }
    },
    { state, effects: [] },
  )
}

describe("pairing display blocker", () => {
  test("a blocker the OS dropped starts again when the setting turns on", () => {
    const held = replay(createPairingMainState(), [
      { type: "screen.set", enabled: true, started: false },
      { type: "blocker.started", id: 7 },
    ])

    expect(held.effects).toEqual([{ type: "blocker.start" }, { type: "persist.screen", enabled: true }])
    expect(selectBlocker(held.state)).toBe(7)

    // The OS dropped blocker 7, so the switch shows off and the user turns it on.
    const again = transitionPairingMain(held.state, { type: "screen.set", enabled: true, started: false })
    expect(again.effects).toEqual([{ type: "blocker.start" }, { type: "persist.screen", enabled: true }])
    expect(selectBlocker(again.state)).toBeUndefined()

    const kept = transitionPairingMain(held.state, { type: "screen.set", enabled: true, started: true })
    expect(kept.state).toBe(held.state)
    expect(kept.effects).toEqual([{ type: "persist.screen", enabled: true }])
  })

  test("turning the setting off stops the blocker", () => {
    const held = replay(createPairingMainState(), [
      { type: "screen.set", enabled: true, started: false },
      { type: "blocker.started", id: 7 },
    ]).state

    const off = transitionPairingMain(held, { type: "screen.set", enabled: false, started: true })
    expect(off.effects).toEqual([
      { type: "blocker.stop", id: 7 },
      { type: "persist.screen", enabled: false },
    ])
    expect(selectBlocker(off.state)).toBeUndefined()
  })
})

describe("pairing main lifetime", () => {
  test("disposing stops the blocker, and a blocker that starts afterwards stops at once", () => {
    const open = replay(createPairingMainState(), [
      { type: "screen.set", enabled: true, started: false },
      { type: "blocker.started", id: 7 },
    ]).state

    const disposed = transitionPairingMain(open, { type: "disposed" })
    expect(disposed.effects).toEqual([{ type: "blocker.stop", id: 7 }])

    expect(transitionPairingMain(disposed.state, { type: "blocker.started", id: 8 }).effects).toEqual([
      { type: "blocker.stop", id: 8 },
    ])
  })
})
