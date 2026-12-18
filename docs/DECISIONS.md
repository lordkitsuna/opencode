# Decisions

Lasting decisions for this fork and the reasons behind them. Search by keyword.

## Base on upstream v2.2.7 (2026-12-17)

v2.2.7 is the last upstream release whose subagent tool blocks until the child finishes by default, with `background: true` as an opt-in. v2.3.0 made subagents always run in the background (upstream PR 63382). Users reported repeated parent wake-ups, extra inference and slot exhaustion on self-hosted servers with limited concurrency (upstream issue 64073). For local inference, one request at a time matters, so the fork starts from v2.2.7 and keeps foreground subagents. Later upstream changes are pulled in selectively.

## Branch layout (2026-12-17)

`local` is the base for all work. `dev` stays an unmodified mirror of upstream so later versions can be compared against it; nothing is committed there.

## Scope of "local inference only" (2026-12-17)

- Providers kept: Ollama, LM Studio, vLLM, `local`, and the generic OpenAI- and Anthropic-compatible protocols, so any local server can be used. Every hosted vendor, its login and OAuth flow go.
- Frontends kept: the Electron desktop app and the web GUI. The desktop app bundles the CLI binary and runs `opencode serve` (`packages/desktop/electron-builder.config.ts:104-110`, `packages/desktop/src/main/service/background-service.ts:69`), so `packages/cli` stays as the server entry even though the TUI goes.
- Dropped: TUI, VS Code extension, opencode.ai account, Zen/Go, usage limits, pairing tunnel, updater, hosting and deployment.

## No release pipeline (2026-12-17)

Upstream's release workflows and `.github/release/` scripts published to upstream's own channels (npm, Homebrew, AUR, Docker, signed desktop builds, the opencode.ai update feed) with upstream's secrets, so they could never run in this fork. They were removed rather than adapted. Build locally with the packages' own build scripts; a release process for the fork, if wanted, is a new decision.

## Gotcha: `packages/app` needs `vite/client` types

The SST-generated `packages/app/src/sst-env.d.ts` was also what referenced `vite/client` for the web app, so deleting it broke `import.meta.glob` and CSS imports in typecheck. `packages/app/src/env.d.ts` now carries the reference.

## Gotcha: TUI is imported by the CLI

`packages/cli` imports `@opencode/tui` from about ten files, including the default command (`packages/cli/src/commands/handlers/default.ts:3`). Removing the TUI means carving those imports out of the CLI, not just deleting `packages/tui`. See section 2 of `docs/inventory/cloud-features.md`.
