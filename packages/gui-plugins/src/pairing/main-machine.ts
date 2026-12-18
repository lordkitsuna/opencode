/** The display sleep blocker main holds, if any. The OS can drop a held one; `started` reports what it still holds. */
export type BlockerState = { readonly status: "released" } | { readonly status: "held"; readonly id: number }

export type PairingMainState =
  | { readonly status: "open"; readonly blocker: BlockerState }
  | { readonly status: "disposed" }

export type PairingMainEvent =
  | { readonly type: "screen.set"; readonly enabled: boolean; readonly started: boolean }
  | { readonly type: "blocker.started"; readonly id: number }
  | { readonly type: "disposed" }

export type PairingMainEffect =
  | { readonly type: "blocker.start" }
  | { readonly type: "blocker.stop"; readonly id: number }
  | { readonly type: "persist.screen"; readonly enabled: boolean }

export type PairingMainTransition = {
  readonly state: PairingMainState
  readonly effects: readonly PairingMainEffect[]
}

export function createPairingMainState(): PairingMainState {
  return { status: "open", blocker: { status: "released" } }
}

export function transitionPairingMain(state: PairingMainState, event: PairingMainEvent): PairingMainTransition {
  if (state.status === "disposed") {
    if (event.type === "blocker.started") return { state, effects: [{ type: "blocker.stop", id: event.id }] }

    return { state, effects: [] }
  }

  if (event.type === "disposed")
    return {
      state: { status: "disposed" },
      effects: state.blocker.status === "held" ? [{ type: "blocker.stop", id: state.blocker.id }] : [],
    }

  if (event.type === "blocker.started")
    return { state: { ...state, blocker: { status: "held", id: event.id } }, effects: [] }

  const held = state.blocker.status === "held" && event.started

  if (event.enabled && held) return { state, effects: [{ type: "persist.screen", enabled: true }] }

  // A blocker the OS dropped counts as released, so turning the setting on starts a new one.
  return {
    state: state.blocker.status === "released" ? state : { ...state, blocker: { status: "released" } },
    effects: [
      ...(event.enabled ? [{ type: "blocker.start" as const }] : []),
      ...(!event.enabled && state.blocker.status === "held"
        ? [{ type: "blocker.stop" as const, id: state.blocker.id }]
        : []),
      { type: "persist.screen", enabled: event.enabled },
    ],
  }
}

export function selectBlocker(state: PairingMainState) {
  return state.status === "open" && state.blocker.status === "held" ? state.blocker.id : undefined
}
