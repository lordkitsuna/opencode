import { createMemo, createSignal, onCleanup, Show, untrack, type Accessor } from "solid-js"
import { createKeyed, usePlugin, type Live, type IpcClient } from "@opencode/plugin/gui"
import type { Pairing } from "./contract"
import { createDispatch } from "./dispatch"
import type definition from "./index"
import {
  createPairingState,
  pairingEffectFailed,
  transitionPairing,
  viewPairingPage,
  type MainStatus,
  type PairingEffect,
} from "./machine"

type Client = IpcClient<typeof Pairing.spec>

export default function PairingPage(props: { pairing: Accessor<Live<Client>> }) {
  const ctx = usePlugin<typeof definition>()
  const ui = ctx.ui

  // The display setting needs pairing's main side.
  const main = () => {
    const live = props.pairing()

    return live.status === "active" ? live : undefined
  }

  const [pairingState, setPairingState] = createSignal(createPairingState())
  const pageView = createMemo(() => viewPairingPage(pairingState()))
  // Each attempt's request and its timeout or retry delay.
  const requests = new Map<number, { controller: AbortController; timer: ReturnType<typeof setTimeout> }>()

  const dispatch = createDispatch({
    read: () => untrack(pairingState),
    write: setPairingState,
    transition: transitionPairing,
    run: (effect: PairingEffect) => run(effect),
    failed: pairingEffectFailed,
  })

  // Starts an attempt whose timer ends it with `expire`; returns the signal for its request.
  const start = (attempt: number, ms: number, expire: () => void) => {
    const controller = new AbortController()

    requests.set(attempt, { controller, timer: setTimeout(expire, ms) })

    return AbortSignal.any([ctx.signal, controller.signal])
  }

  // Reads or changes the display sleep setting through the generation that asked for it. `screenActive` has no input,
  // so its options are its only argument. The attempt's signal ends either call at its timeout, or when the page or
  // that generation goes away.
  const runScreen = (effect: Extract<PairingEffect, { type: "read-screen" | "set-screen" }>) => {
    const attempt = effect.attempt

    const fail = () =>
      dispatch({ type: effect.type === "read-screen" ? "screen.read.failed" : "screen.change.failed", attempt })

    const live = main()

    if (live?.generation !== effect.generation) return fail()

    const signal = start(attempt, effect.timeoutMs, fail)

    if (effect.type === "read-screen")
      return void live.value
        .screenActive({ signal })
        .then((enabled) => dispatch({ type: "screen.read.succeeded", attempt, enabled }), fail)

    void live.value
      .setScreenActive(effect.enabled, { signal })
      .then(() => dispatch({ type: "screen.change.succeeded", attempt }), fail)
  }

  const run = (effect: PairingEffect) => {
    if (effect.type === "abort") {
      const request = requests.get(effect.attempt)

      requests.delete(effect.attempt)
      clearTimeout(request?.timer)
      request?.controller.abort()

      return
    }

    if (effect.type === "wait") {
      const attempt = effect.attempt

      return void start(attempt, effect.delayMs, () => dispatch({ type: "wait.ended", attempt }))
    }

    runScreen(effect)
  }

  // Follows pairing's main side through its generations, and its pending and inactive states, which a `Live`
  // source to `createKeyed` would not tell apart.
  createKeyed(
    (): MainStatus => {
      const live = props.pairing()

      return live.status === "active" ? { status: "active", generation: live.generation } : { status: live.status }
    },
    (status) => dispatch({ type: "main.changed", main: status }),
    {
      equals: (previous, next) =>
        previous.status === next.status &&
        (previous.status !== "active" || next.status !== "active" || previous.generation === next.generation),
    },
  )
  onCleanup(() => dispatch({ type: "disposed" }))

  return (
    <ui.SettingsLayout title={ctx.t("title")} description={ctx.t("description")}>
      <ui.SettingsSection
        footer={
          <Show when={pageView().screenError}>
            <div class="flex flex-wrap items-center gap-2">
              <p class="text-text-danger-base" role="alert">
                {ctx.t("screenActive.error")}
              </p>
              <ui.Button size="small" variant="ghost" onClick={() => dispatch({ type: "screen.retry" })}>
                {ctx.t("retry")}
              </ui.Button>
            </div>
          </Show>
        }
      >
        <ui.SettingsRow title={ctx.t("pair.title")} description={ctx.t("pair.terminal")} />
        <Show when={pageView().mainActive}>
          <ui.SettingsRow
            id="settings-keep-screen-active"
            title={ctx.t("screenActive.title")}
            description={ctx.t("screenActive.description")}
          >
            <ui.Switch
              label={ctx.t("screenActive.title")}
              hideLabel
              checked={pageView().screenChecked}
              disabled={pageView().screenDisabled}
              onChange={(enabled) => dispatch({ type: "screen.toggled", enabled })}
            />
          </ui.SettingsRow>
        </Show>
      </ui.SettingsSection>
    </ui.SettingsLayout>
  )
}
