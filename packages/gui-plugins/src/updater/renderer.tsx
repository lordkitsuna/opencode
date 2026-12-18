import { type Plugin } from "@opencode/plugin/gui"
import { webUpdates } from "./web"
import type definition from "./index"

// Only the web app updates, to the newer build its own server serves; the desktop app does not update itself.
const setup: Plugin.Setup<typeof definition> = (ctx) => {
  if (!ctx.desktop) webUpdates(ctx)
}

export default setup
