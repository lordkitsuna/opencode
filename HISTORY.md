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
