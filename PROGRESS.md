## State

The fork's base branch `local` is upstream v2.2.7, the last version with foreground subagents. Removed so far: hosting, deployment and upstream automation (inventory section 1), and the opencode.ai account, Zen/Go provider, watches, usage limits and Go upsell (most of section 3). The TUI, `run`, mini mode and ACP are kept. Updates, telemetry, pairing, the rest of section 3, hosted providers and hosted tools are still in place.

## Next

The user asked for stacked PRs: each step branches from the previous step's branch and its PR targets that branch, until a step needs the user's choice or something blocks. Order: `remove-updater`, `remove-telemetry`, `remove-remote-pairing`, then the rest of section 3, where the user decides item by item.

Next is `remove-updater` (type `refactor`, inventory section 4): no binary checks for or installs updates from opencode.ai, Homebrew, npm or upstream's GitHub releases.

- CLI: `packages/cli/src/services/updater.ts` (opencode.ai update API at `:283-284`, install script at `:483-484`), `packages/cli/src/services/update-preflight.tsx`, `packages/cli/src/commands/handlers/upgrade.ts` and its `upgrade` command in `packages/cli/src/commands/commands.ts:71`, and the updater wiring in `packages/cli/src/commands/handlers/default.ts:9-10,24,62-69,126-140`.
- TUI: `packages/tui/src/context/update-notification.tsx`, the `updater` input of `packages/tui/src/app.tsx:198,430` and its command at `:507,1052-1058`.
- Desktop: the `gui-plugins` updater plugin (`packages/gui-plugins/src/updater/`, registered in `packages/gui-plugins/src/main.ts:11,29` and `renderer.ts:20-21,49`; electron-updater is loaded in `updater/main.ts:26`), and the `publish` feed in `packages/desktop/electron-builder.config.ts:224,243`. Check first what `updater/web-machine.ts` and `web-driver.ts` do: if they only reload a newer locally served web bundle, that part is not cloud and may stay. The "What's new" and beta-notes pieces read upstream's GitHub (`updater/beta-notes.ts:3`) and go with the updater.
- Config: existing configs with `autoupdate` or update settings must still load (`packages/core/src/config/normalize.ts:73-74` migrates the legacy key). Keep the keys accepted, or make them ignored, rather than rejecting them.
- Verify with `bun run check`, `bun run lint:changed origin/local` (UI packages), and the tests against the baseline in `AGENTS.md`; account for every deleted test.
