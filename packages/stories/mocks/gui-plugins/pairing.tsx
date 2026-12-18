import type { JSX } from "solid-js"
import type { IpcClient } from "../../../plugin/src/gui/index"
import type { Pairing } from "../../../gui-plugins/src/pairing/contract"
// The pairing page renders inside the app's settings page, which brings these styles.
import "@/settings/settings.css"

/**
 * A pairing main entry. `screenFails` makes the page's first read of the display sleep setting and its three retries
 * fail; later reads and changes work.
 */
export function pairingMain(input: { screenFails?: boolean }) {
  const state = { screen: false, screenFailures: input.screenFails ? 4 : 0 }
  const client: IpcClient<typeof Pairing.spec> = {
    screenActive: async () => {
      if (state.screenFailures > 0) {
        state.screenFailures -= 1
        throw new Error("The display sleep setting could not be read")
      }

      return state.screen
    },
    setScreenActive: async (enabled) => {
      state.screen = enabled
    },
    state: () => undefined,
    on: () => () => undefined,
  }

  return { client }
}

/** Lays the pairing page out as the app's settings page does. */
export function PairingHost(props: { children: JSX.Element }) {
  return (
    <div class="settings-screen" style={{ "max-width": "820px", padding: "32px", margin: "0 auto" }}>
      {props.children}
    </div>
  )
}
