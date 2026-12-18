## State

The fork's base branch `local` is upstream v2.2.7, the last version with foreground subagents. Hosting, deployment and upstream's release and triage automation are removed (inventory section 1); `bun run check` and every package's tests still match the baseline in `AGENTS.md`. The TUI, opencode.ai services, hosted providers and hosted tools are still in place.

## Next

Step `remove-tui` (inventory section 2): drop `packages/tui` and carve it out of `packages/cli`, which stays as the desktop app's `serve` sidecar. Ask the user three things before starting, because they decide what the CLI keeps:

1. What `opencode` with no arguments should do once the TUI is gone (`src/commands/handlers/default.ts:3` starts it today): print help, start `serve`, or something else.
2. Whether to keep `opencode run` (`src/run/run.ts`, `src/run/noninteractive.ts`) and the inline "mini" frontend (`src/mini.ts`, `src/mini-host.ts`, `src/commands/handlers/mini.ts`), which both use TUI modules.
3. Whether to keep ACP (`src/acp/`), the editor protocol; it is local, so the default is to keep it.

CLI imports of `@opencode/tui` to resolve (all under `packages/cli`):

- Helpers to move into the CLI if their callers stay: `@opencode/tui/mini/tool` (`src/acp/tool.ts:4`, `src/run/run.ts:10`, `src/run/noninteractive.ts:17`), `@opencode/tui/plugin/...` discovery (`src/commands/handlers/plugin/list.ts:14`), `@opencode/tui/util/form` (`src/commands/handlers/auth/form.ts:4`), spinner (`src/ui/timeline.tsx:4`).
- Config: `src/config/schema.ts:1` builds the CLI config schema from `@opencode/tui/config`, and `src/config/migrate.ts:3-5` migrates v1 TUI keybinds. Removing TUI config keys changes the config schema; existing configs with a `tui` section must still load (check whether unknown keys are rejected).
- Goes with the updater in a later step, but imports the TUI now: `src/services/update-preflight.tsx:7-9`.
- Dev tooling and tests: `dev/vite.ts:11`, `dev/host.d.ts:2`, `dev/README.md`, `test/import-boundaries.test.ts:29-30`; root `package.json` scripts `dev:live`, `dev:vite:live` (TUI channel); `AGENTS.md` sections "Live TUI Testing", "TUI Stories", "TUI Theme Tokens" and the `tui-tests` skill.

Probably two PRs: first move the shared helpers into the CLI (no behaviour change), then delete the TUI and the commands the user doesn't keep. Verify with `bun run check` and the tests against the baseline; the `tui` package's counts drop out.
