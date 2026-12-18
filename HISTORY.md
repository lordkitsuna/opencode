# History

One "as built" entry per finished step, newest last.

## agent-files (cloud session, 2026-12-17)

- Created branch `local` from upstream tag v2.2.7 (`fedc6f208a`). Checked the reason for the base: v2.2.7's subagent tool runs in the foreground by default and takes `background: true` (`packages/core/src/tool/plugin/subagent.ts:44-61,200-243`); v2.3.0 always runs subagents in the background (upstream PR 63382, upstream issue 64073).
- Added the fork section and baseline counts to `AGENTS.md`, plus `PROGRESS.md`, this file, `docs/DECISIONS.md` and `docs/inventory/cloud-features.md`. Ignored `.agent-tmp/`.
- No code changed.
