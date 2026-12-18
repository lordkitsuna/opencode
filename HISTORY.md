# History

One "as built" entry per finished step, newest last.

## agent-files (cloud session, 2026-12-17)

- Created branch `local` from upstream tag v2.2.7 (`fedc6f208a`). Checked the reason for the base: v2.2.7's subagent tool runs in the foreground by default and takes `background: true` (`packages/core/src/tool/plugin/subagent.ts:44-61,200-243`); v2.3.0 always runs subagents in the background (upstream PR 63382, upstream issue 64073).
- Added the fork section and baseline counts to `AGENTS.md`, plus `PROGRESS.md`, this file, `docs/DECISIONS.md` and `docs/inventory/cloud-features.md`. Ignored `.agent-tmp/`.
- No code changed.

## remove-deploy-infra (cloud session, 2026-12-17)

- Deleted hosting and deployment: `sst.config.ts`, `infra/`, every generated `sst-env.d.ts`, `services/`, `packages/{web,function,stats}`, `salesforce/`, `sdks/vscode`.
- Deleted upstream's GitHub automation: deploy, release, nightly, triage and bot workflows, `.github/release/`, `.github/nix-hashes/`, `script/release.ts`, `.github/CODEOWNERS`, and the site translator agent. Kept the `check*.yml` workflows.
- Root `package.json`: removed `dev:stats`, `dev:site`, the `services/*` and `packages/stats/*` workspaces, `sst`, and ten catalog entries nothing uses any more. `bun.lock` lost 748 package versions and gained none.
- `packages/app/src/env.d.ts` now references `vite/client` itself; the deleted SST file used to provide it.
- Kept `strobe.json` and `@hona/strobe`: they are a local benchmark harness, not a hosted service (the first inventory had this wrong).
- `bun run check` and all package tests match the baseline; `function`'s 7 tests are gone with the package.
- Scope change recorded in the same PR: the TUI, `run`, mini mode and ACP are kept, so the planned `remove-tui` step was dropped. The opencode.ai work is split into several PRs (see `PROGRESS.md`).

## remove-opencode-account (cloud session, 2026-12-18)

- Removed the opencode.ai Console account, the opencode provider plugin (Zen/Go, device login, Console skills, instructions and web search), server-side watches, and `OPENCODE_DISABLE_FREE_MODELS`.
- Removed usage limits end to end, including the experimental route `/api/experimental/usage/limits`; regenerated `packages/protocol/openapi.json` and the client.
- Removed the Go upsell, limit dialogs, tray, `/usage` dialogs and limit labels from the web GUI and the TUI, with their translation strings (only keys no remaining code uses).
- Old opencode.ai session errors keep their schema types and now render as plain errors (`docs/DECISIONS.md`).
- Kept for the provider step: `@opencode/ai`'s opencode adapter and the cosmetic `opencode` provider-id checks.
- Tests: deleted tests only for removed code (core 103, app 26, tui 14, server 3, session-ui 2; each count checked by running those tests on the old code). Narrowed two tests to the parts still in scope: the plugin-supervisor removal test (policy plugin only) and the embedder-fetch test (remote MCP only). The client API-shape test no longer lists the removed route.
- Found: `bun run typecheck:e2e` in `packages/app` fails with 178 errors that none of the touched files cause (the same 178 with the deleted SST type files put back). It is not part of `bun run check`.

## remove-updater (cloud session, 2026-12-18)

- CLI: removed the updater service, the `upgrade` command and the default command's background update checks. Install-method detection and removal for `opencode uninstall` moved unchanged into `packages/cli/src/services/installation.ts`, with their tests in `packages/cli/test/installation.test.ts`.
- TUI: removed the update notice, `/update` and the update line of the exit message.
- Server, schema, API: removed the ephemeral installation events and their unused server hooks; regenerated `openapi.json` and the client.
- Desktop and web GUI: removed the desktop updater (electron-updater, update feeds, `app-update.yml`), What's New and beta notes, the release-notes setting, the crash page's update buttons and the `@opencode/plugin/gui/updater` contract. The web app's local service-worker update flow stays.
- `bun.lock` edited by hand because `bun install` cannot save it here (see `docs/DECISIONS.md`); checked with `bun install --frozen-lockfile`.
- Separate commit: dropped the `astro`/`@astrojs/starlight` overrides that `remove-deploy-infra` left behind.
- Tests: deleted with the removed code: cli 53 (plus 5 skipped), desktop 46, gui-plugins 76, tui 5, app 1 (the crash-page timeout test). Added cli 15 (plus 1 skipped) in the new installation test. The crash-page machine tests and the TUI global-event test were rewritten for what remains.
- Separate commit: removed the two `packages/app` storage-migration cases for the deleted What's New stores (`plugin.updater.releaseNotes`, `plugin.updater.seen`). They live in `test-browser/plugin-migrations.test.ts`, which `bun run test:unit` does not run, so the step's checks missed them; `bun run test` in `packages/app` now passes.

## remove-telemetry (cloud session, 2026-12-18)

- Removed Sentry from the web app and desktop app (initialisation, error-boundary capture, source-map upload, the crash page's Report button) and its two dependencies. `desktopVersion()` moved from `startup/sentry.ts` to `startup/version.ts`.
- Removed OTLP export and the eleven OpenTelemetry dependencies; `Observability.layer` builds only the local file loggers, as it did before whenever no endpoint was set.
- The crash page links to the fork's GitHub issues with new English-only keys (`error.page.issue.*`); the old report and Discord keys are gone from every locale.
- `bun.lock` edited by hand (16 dependency lines and 28 orphaned packages removed) and checked with `bun install --frozen-lockfile`.
- Tests: deleted with the removed code: core 4 (OTLP resource and fallback), util 1 (OTLP export), app 1 (Report). The desktop first-paint test keeps its "no await before render" check without the Sentry part.
- Recorded the user's decisions on telemetry, pairing, MCP OAuth, voice and the kept features in `docs/DECISIONS.md`.

## remove-remote-pairing (cloud session, 2026-12-18)

- CLI and server: removed the OpenTunnel relay (`packages/cli/src/services/remote-tunnel.ts`), the server's remote URLs, the background service's `remote` setting with its consent and route repair, and `opencode pair --remote`/`--yes`. `opencode pair` prints the local network addresses, as before without `--remote`.
- Old service configs that set remote access still load; the keys are ignored and drop out on the next write (new test in `packages/cli/test/service.test.ts`).
- Desktop: the pairing settings page no longer has the dialog, QR code, copy link or remote-access switch, because without the relay they had nothing to show (user decision, `docs/DECISIONS.md`). It now tells people to run `opencode pair` and keeps "Keep screen active". Pairing's main entry only holds the display sleep blocker; its machines lost the service-command queue.
- Removed `@opentunnel/client` (and `@opentunnel/protocol`) from `packages/cli/package.json`, `bunfig.toml` and `bun.lock`, edited by hand and checked with `bun install --frozen-lockfile`.
- Updated the `packages/gui-plugins/README.md` pairing walkthrough (its source blocks are checked by `sdk-docs`) and two stale mentions in `packages/gui-plugins/AGENTS.md`; the pairing stories now show the page with and without main.
- Tests: deleted with the removed code: cli 7 (remote consent 5, remote service settings 2), gui-plugins 29 (copy machine 6, remote address 3, page machine 17, main command queue 3). The page machine, main machine and dispatch tests were rewritten for the display setting alone; the server's remote-URL test now checks that `/api/info` lists the local address.

## remove-hosted-voice (cloud session, 2026-12-18)

- `packages/core/src/voice.ts`: removed the fallback that started GPT-Live on opencode.ai's hosted endpoint with an OpenCode Console sign-in or key (`x-opencode-org-id`). Voice sessions now start only with the provider's own API key; the GPT-Live error message no longer mentions the Console.
- `packages/ai/src/experimental/realtime.ts`: the generic `baseURL`/`headers` options stay; their comments no longer name OpenCode's host.
- Voice through OpenAI, xAI and Google is kept for now and goes with the hosted-provider step.
- Tests: deleted core 1 (the hosted GPT-Live test). The model-list test now checks that a Console connection leaves GPT-Live unavailable.
- Separate commit: removed a comment in `packages/client/src/solid/data.ts` that `remove-opencode-account` left behind when it removed the `usageLimits` field it described.

## remove-stats-links (cloud session, 2026-12-18)

- `opencode stats`: removed the `opencode.ai` footer line, and the blank line before it, from the summary card. The command itself is kept (user decision).
- Tests: no test checked the footer; the summary test now asserts it is gone (it fails on the old code).

## remove-mcp-cimd (cloud session, 2026-12-18)

- The user changed the MCP OAuth decision: OAuth stays and only its opencode.ai parts go (`docs/DECISIONS.md`).
- `packages/core/src/mcp/oauth.ts`: removed CIMD, which sent `https://opencode.ai/oauth/opencode/client.json` as the client id when a server offered it. Logins now use a configured `client_id` or register a client dynamically. The registration metadata keeps `client_name` and drops `client_uri` and `logo_uri` on opencode.ai.
- A credential made through CIMD keeps refreshing with that client, so nobody is signed out. A new login does not reuse it and registers its own client.
- Tests: the CIMD test now checks that a server offering CIMD gets a dynamic registration; the registration test checks that the metadata has no homepage or logo; a new test checks that a login does not reuse a CIMD client. All three fail on the old code. core +1.
