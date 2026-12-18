# Decisions

Lasting decisions for this fork and the reasons behind them. Search by keyword.

## Base on upstream v2.2.7 (2026-12-17)

v2.2.7 is the last upstream release whose subagent tool blocks until the child finishes by default, with `background: true` as an opt-in. v2.3.0 made subagents always run in the background (upstream PR 63382). Users reported repeated parent wake-ups, extra inference and slot exhaustion on self-hosted servers with limited concurrency (upstream issue 64073). For local inference, one request at a time matters, so the fork starts from v2.2.7 and keeps foreground subagents. Later upstream changes are pulled in selectively.

## Branch layout (2026-12-17)

`local` is the base for all work. `dev` stays an unmodified mirror of upstream so later versions can be compared against it; nothing is committed there.

## Scope of "local inference only" (2026-12-17)

- Providers kept: Ollama, LM Studio, vLLM, `local`, and the generic OpenAI- and Anthropic-compatible protocols, so any local server can be used. Every hosted vendor, its login and OAuth flow go.
- Frontends kept: the TUI, the CLI (including `run`, the inline "mini" mode and ACP), the Electron desktop app and the web GUI. The desktop app bundles the CLI binary and runs `opencode serve` (`packages/desktop/electron-builder.config.ts:104-110`, `packages/desktop/src/main/service/background-service.ts:69`), so `packages/cli` is also the server entry for the desktop app.
- Dropped: VS Code extension, opencode.ai account, Zen/Go, usage limits, pairing tunnel, updater, hosting and deployment.

## No release pipeline (2026-12-17)

Upstream's release workflows and `.github/release/` scripts published to upstream's own channels (npm, Homebrew, AUR, Docker, signed desktop builds, the opencode.ai update feed) with upstream's secrets, so they could never run in this fork. They were removed rather than adapted. Build locally with the packages' own build scripts; a release process for the fork, if wanted, is a new decision.

## Gotcha: `packages/app` needs `vite/client` types

The SST-generated `packages/app/src/sst-env.d.ts` was also what referenced `vite/client` for the web app, so deleting it broke `import.meta.glob` and CSS imports in typecheck. `packages/app/src/env.d.ts` now carries the reference.

## TUI kept (2026-12-17)

The first scope dropped the TUI. On review it was kept, together with `opencode run`, the inline "mini" mode and ACP: they are local and the CLI is built around them (`packages/cli` imports `@opencode/tui` from about fifteen files). Cloud features inside the TUI (the Go upsell dialog, usage limits) are removed with the features they belong to, not with the TUI.

## Old session errors stay readable (2026-12-18)

Sessions recorded before the fork may hold the opencode.ai error types `provider.free-limit`, `provider.go-limit`, `provider.budget-limit` and `provider.model-budget-limit`. Session history is durable, so those types stay in the session error schema and old sessions still load. Nothing produces them any more, and the TUI and web timeline show them like any other error: "Error: " and the stored message, with no Go upsell or reset time.

## Usage limits removed rather than adapted (2026-12-18)

The usage-limits feature (route, schema, dialogs, labels) only ever showed an opencode.ai Console workspace's Go allowance and budgets. Local servers have no such budgets, so it was removed whole, not generalised. The TUI prompt footer keeps its generic `limit` layout slot (`packages/tui/src/component/prompt/metadata.tsx`) because its layout tests are built around it; nothing fills it now.

## No self-update (2026-12-18)

Nothing in the fork updates itself: the CLI, TUI and desktop app had updaters that checked opencode.ai, npm, Homebrew and WinGet and installed upstream's releases, which would replace a fork build with upstream's. They were removed rather than pointed elsewhere, because the fork has no release channel (see "No release pipeline"). Install a new build yourself.

Two things stay: the web app's update flow, which only offers a newer web build served by the local server, and `opencode uninstall`'s install-method detection (`packages/cli/src/services/installation.ts`), which still recognises upstream's channels so an upstream install can be removed. A fork build matches none of them, and uninstall then says to remove the binary by hand, as before. Config keys `update` and `autoupdate` still parse so existing configs load.

## Gotcha: `bun install` and the `ghostty-web` download (2026-12-18)

In a network that blocks `api.github.com` for `anomalyco/ghostty-web`, `bun install` fails on that package and does not save `bun.lock`, so dependency removals don't reach the lockfile. In the cloud session the lockfile was edited by hand instead (remove the dependency, its patch and any package entry nothing references any more), then checked with `bun install --frozen-lockfile`: it refuses a lockfile that doesn't match `package.json` ("lockfile had changes") before it downloads anything. On a normal network just run `bun install`.

## Telemetry, pairing and other opencode.ai pieces (2026-12-18)

Decided by the user:

- Remove all telemetry: Sentry and OTLP export. Logs stay in local files only.
- The crash page asks people to report errors in the fork's GitHub issues (`https://github.com/lordkitsuna/opencode/issues`).
- Pairing: drop the OpenTunnel relay, keep pairing on the local network (or through a tunnel the user runs).
- Desktop pairing (decided while building `remove-remote-pairing`): the desktop's pairing dialog only ever paired through the relay: its link and QR code used the server's HTTPS address, which only the tunnel provided. The dialog, its QR code and copy link are removed. Settings → Pairing tells people to run `opencode pair` in a terminal, which prints LAN addresses, a code and a QR code, and keeps "Keep screen active".
- Old service configs that set `remote` or `remoteAccepted` still load: the keys are ignored, and the next `opencode service set` drops them.
- Remove MCP OAuth (remote MCP servers that need opencode.ai-hosted client metadata) and hosted voice.
- MCP OAuth, revised by the user while building it: keep OAuth for remote MCP servers and drop only its opencode.ai parts. Only CIMD (opencode.ai's client metadata document sent as the client id) depended on opencode.ai; a configured `client_id` and dynamic client registration work with any server. The registration metadata no longer names opencode.ai as homepage or logo. Sign-ins made through CIMD keep refreshing with that client; the next login registers a client of its own.
- Keep: the npm plugin update check, managed policy and `.well-known` config, and the stats command without its opencode.ai links.
