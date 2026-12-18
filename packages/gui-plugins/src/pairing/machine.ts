/** How many times a failed read of the display sleep setting is tried again, as a query's default retries did. */
export const SCREEN_READ_RETRIES = 3

/** The wait before read retry `failures`: 1, 2, then 4 seconds, a query's default backoff. */
export function screenReadDelay(failures: number) {
  return Math.min(1_000 * 2 ** failures, 30_000)
}

/** How long one read or change of the display sleep setting may take. */
export const SCREEN_TIMEOUT_MS = 15_000

/** Pairing's main side as the page reads it: the display sleep setting changes only through it. */
export type MainStatus =
  | { readonly status: "active"; readonly generation: number }
  /** The main side is starting or restarting. */
  | { readonly status: "pending" }
  /** The main side is disabled or failed, or this is the web. */
  | { readonly status: "inactive" }

/** Whether main keeps the display awake, read and changed through one generation of pairing's main side. */
export type ScreenState =
  | { readonly status: "pending" }
  | { readonly status: "inactive" }
  | {
      readonly status: "loading"
      readonly generation: number
      readonly attempt: number
      /** A read runs, or the wait before the next read after a failure. */
      readonly step: "reading" | "waiting"
      readonly failures: number
    }
  | { readonly status: "ready"; readonly generation: number; readonly enabled: boolean }
  | {
      readonly status: "changing"
      readonly generation: number
      readonly attempt: number
      readonly enabled: boolean
      /** The setting before the change, when it was known. */
      readonly previous: boolean | undefined
    }
  | { readonly status: "failed"; readonly generation: number; readonly previous: boolean | undefined }
  | { readonly status: "disposed" }

/**
 * The pairing page: the display sleep setting, which follows main's generations. `issued` is the last attempt handed
 * out.
 */
export type PairingState = {
  readonly issued: number
  readonly screen: ScreenState
}

export type PairingEvent =
  | { readonly type: "main.changed"; readonly main: MainStatus }
  | { readonly type: "screen.read.succeeded"; readonly attempt: number; readonly enabled: boolean }
  /** The display sleep setting's read failed or timed out. */
  | { readonly type: "screen.read.failed"; readonly attempt: number }
  /** The user flipped the "Keep screen active" switch. */
  | { readonly type: "screen.toggled"; readonly enabled: boolean }
  /** The user clicked "Try again" beside the display sleep setting's error. */
  | { readonly type: "screen.retry" }
  | { readonly type: "screen.change.succeeded"; readonly attempt: number }
  /** The display sleep setting's change failed or timed out. */
  | { readonly type: "screen.change.failed"; readonly attempt: number }
  /** A `wait` effect's delay ended. */
  | { readonly type: "wait.ended"; readonly attempt: number }
  | { readonly type: "disposed" }

export type PairingEffect =
  | { readonly type: "read-screen"; readonly generation: number; readonly attempt: number; readonly timeoutMs: number }
  | {
      readonly type: "set-screen"
      readonly generation: number
      readonly attempt: number
      readonly enabled: boolean
      readonly timeoutMs: number
    }
  /** Waits before the next read of the setting; ends with `wait.ended`. */
  | { readonly type: "wait"; readonly attempt: number; readonly delayMs: number }
  /** Ends an attempt's request and timer. */
  | { readonly type: "abort"; readonly attempt: number }

export type PairingTransition = { readonly state: PairingState; readonly effects: readonly PairingEffect[] }

const NONE: readonly PairingEffect[] = []

export function createPairingState(): PairingState {
  return { issued: 0, screen: { status: "pending" } }
}

/**
 * The display sleep setting. After a failure, "Try again" reads it afresh, and the switch stays enabled, so flipping it
 * sets the value outright.
 */
export function transitionPairing(state: PairingState, event: PairingEvent): PairingTransition {
  const screen = state.screen
  const attempt = state.issued + 1

  if (screen.status === "disposed") return { state, effects: NONE }

  if (event.type === "disposed") return { state: { ...state, screen: { status: "disposed" } }, effects: abort(screen) }

  if (event.type === "main.changed") {
    const main = event.main

    if (main.status !== "active") {
      if (screen.status === main.status) return { state, effects: NONE }

      return { state: { ...state, screen: { status: main.status } }, effects: abort(screen) }
    }

    if ("generation" in screen && screen.generation === main.generation) return { state, effects: NONE }

    // The setting is read again through the new generation, so it keeps no answer or error from the last one.
    return {
      state: {
        ...state,
        issued: attempt,
        screen: { status: "loading", generation: main.generation, attempt, step: "reading", failures: 0 },
      },
      effects: [
        ...abort(screen),
        { type: "read-screen", generation: main.generation, attempt, timeoutMs: SCREEN_TIMEOUT_MS },
      ],
    }
  }

  if (event.type === "screen.retry") {
    if (screen.status !== "failed") return { state, effects: NONE }

    return {
      state: {
        ...state,
        issued: attempt,
        screen: { status: "loading", generation: screen.generation, attempt, step: "reading", failures: 0 },
      },
      effects: [{ type: "read-screen", generation: screen.generation, attempt, timeoutMs: SCREEN_TIMEOUT_MS }],
    }
  }

  if (event.type === "screen.read.succeeded" || event.type === "screen.read.failed") {
    if (screen.status !== "loading" || screen.step !== "reading" || screen.attempt !== event.attempt)
      return { state, effects: NONE }

    const effects: readonly PairingEffect[] = [{ type: "abort", attempt: event.attempt }]

    if (event.type === "screen.read.succeeded")
      return {
        state: { ...state, screen: { status: "ready", generation: screen.generation, enabled: event.enabled } },
        effects,
      }

    if (screen.failures >= SCREEN_READ_RETRIES)
      return {
        state: { ...state, screen: { status: "failed", generation: screen.generation, previous: undefined } },
        effects,
      }

    return {
      state: {
        ...state,
        issued: attempt,
        screen: { ...screen, attempt, step: "waiting", failures: screen.failures + 1 },
      },
      effects: [...effects, { type: "wait", attempt, delayMs: screenReadDelay(screen.failures) }],
    }
  }

  if (event.type === "wait.ended") {
    if (screen.status !== "loading" || screen.step !== "waiting" || screen.attempt !== event.attempt)
      return { state, effects: NONE }

    return {
      state: { ...state, issued: attempt, screen: { ...screen, attempt, step: "reading" } },
      effects: [
        { type: "abort", attempt: event.attempt },
        { type: "read-screen", generation: screen.generation, attempt, timeoutMs: SCREEN_TIMEOUT_MS },
      ],
    }
  }

  if (event.type === "screen.toggled") {
    if (screen.status !== "ready" && screen.status !== "failed") return { state, effects: NONE }

    if (screen.status === "ready" && screen.enabled === event.enabled) return { state, effects: NONE }

    return {
      state: {
        ...state,
        issued: attempt,
        screen: {
          status: "changing",
          generation: screen.generation,
          attempt,
          enabled: event.enabled,
          previous: screen.status === "ready" ? screen.enabled : screen.previous,
        },
      },
      effects: [
        {
          type: "set-screen",
          generation: screen.generation,
          attempt,
          enabled: event.enabled,
          timeoutMs: SCREEN_TIMEOUT_MS,
        },
      ],
    }
  }

  if (screen.status !== "changing" || screen.attempt !== event.attempt) return { state, effects: NONE }

  return {
    state: {
      ...state,
      screen:
        event.type === "screen.change.succeeded"
          ? { status: "ready", generation: screen.generation, enabled: screen.enabled }
          : { status: "failed", generation: screen.generation, previous: screen.previous },
    },
    effects: [{ type: "abort", attempt: event.attempt }],
  }
}

function abort(screen: ScreenState): readonly PairingEffect[] {
  return screen.status === "loading" || screen.status === "changing" ? [{ type: "abort", attempt: screen.attempt }] : []
}

/** The event that reports an effect that threw before it could answer, so its phase still ends. */
export function pairingEffectFailed(effect: PairingEffect): PairingEvent | undefined {
  if (effect.type === "read-screen") return { type: "screen.read.failed", attempt: effect.attempt }

  if (effect.type === "set-screen") return { type: "screen.change.failed", attempt: effect.attempt }

  if (effect.type === "wait") return { type: "wait.ended", attempt: effect.attempt }

  return undefined
}

/** What the pairing settings page shows. */
export function viewPairingPage(state: PairingState) {
  const screen = state.screen

  return {
    mainActive: screen.status !== "pending" && screen.status !== "inactive" && screen.status !== "disposed",
    screenChecked:
      ((screen.status === "changing" || screen.status === "ready") && screen.enabled) ||
      (screen.status === "failed" && screen.previous === true),
    // A failed read or change keeps the switch enabled, so flipping it tries again.
    screenDisabled: screen.status !== "ready" && screen.status !== "failed",
    // The error shows with "Try again", which reads the setting again.
    screenError: screen.status === "failed",
  }
}
