import { PairingHost, pairingMain } from "../../../stories/mocks/gui-plugins/pairing"
import PairingPage from "./page"

const story = (input: { screenFails?: boolean }, main = true) => ({
  render: () => {
    const mock = pairingMain(input)

    return (
      <PairingHost>
        <PairingPage
          pairing={() =>
            main ? { status: "active", value: mock.client, generation: 1 } : { status: "inactive", reason: "disabled" }
          }
        />
      </PairingHost>
    )
  },
})

export default {
  title: "Plugins/Pairing",
  id: "plugins-pairing",
  parameters: {
    docs: {
      description: {
        component: "Settings → Pairing on desktop: how to pair from the terminal, and the display sleep setting.",
      },
    },
  },
}

/** Pairing's main side answers, so the display sleep setting shows. */
export const Default = story({})

/** Pairing's main side is not running, so only the pairing instructions show. */
export const WithoutMainProcess = story({}, false)

/** The display sleep setting cannot be read at first; after the retries, Try again reads it and the switch stays enabled. */
export const ScreenSettingFails = story({ screenFails: true })
