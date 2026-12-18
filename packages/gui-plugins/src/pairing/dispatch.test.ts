import { describe, expect, test } from "bun:test"
import { createDispatch } from "./dispatch"
import { createPairingState, pairingEffectFailed, transitionPairing, type PairingEffect } from "./machine"

// A rejection reaches its handler one microtask later.
const flush = () => Promise.resolve()

describe("createDispatch", () => {
  test("an effect that throws reports its failure, and later events still apply", async () => {
    const ran: PairingEffect["type"][] = []
    const box = { state: createPairingState() }

    const dispatch = createDispatch({
      read: () => box.state,
      write: (state) => void (box.state = state),
      transition: transitionPairing,
      run: (effect) => {
        ran.push(effect.type)

        // A client call that throws before it returns a promise.
        if (effect.type === "read-screen") throw new Error("Ipc is gone")
      },
      failed: pairingEffectFailed,
    })

    dispatch({ type: "main.changed", main: { status: "active", generation: 1 } })
    await flush()

    // The read that threw counts as a failed read, which waits and tries again.
    expect(box.state.screen).toMatchObject({ status: "loading", step: "waiting", failures: 1 })
    expect(ran).toEqual(["read-screen", "abort", "wait"])

    dispatch({ type: "disposed" })

    expect(box.state.screen).toEqual({ status: "disposed" })
  })

  test("an event an effect dispatches synchronously applies after the current one", () => {
    const order: string[] = []
    const box = { state: createPairingState() }

    const dispatch = createDispatch({
      read: () => box.state,
      write: (state) => void (box.state = state),
      transition: transitionPairing,
      run: (effect) => {
        order.push(`${effect.type}:${box.state.screen.status}`)

        if (effect.type === "read-screen")
          dispatch({ type: "screen.read.succeeded", attempt: effect.attempt, enabled: true })
      },
      failed: pairingEffectFailed,
    })

    dispatch({ type: "main.changed", main: { status: "active", generation: 1 } })

    expect(order).toEqual(["read-screen:loading", "abort:ready"])
    expect(box.state.screen).toEqual({ status: "ready", generation: 1, enabled: true })
  })
})
