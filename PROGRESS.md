## State

The fork's base branch `local` is upstream v2.2.7, the last version with foreground subagents. The agent memory files, the fork rules in `AGENTS.md`, the baseline check and test counts, and the cloud-feature inventory (`docs/inventory/cloud-features.md`) are in place. No code has been removed yet.

## Next

Step `remove-deploy-infra` (branch `remove-deploy-infra`, PR into `local`, type `chore`): delete hosting, deployment and repo automation, as listed in section 1 of `docs/inventory/cloud-features.md`.

- Delete: `sst.config.ts`, `sst-env.d.ts`, `infra/`, `services/`, `packages/web`, `packages/function`, `packages/stats`, `salesforce/`, `sdks/vscode`, `strobe.json`, and the workflows `deploy*.yml`, `release*.yml`, `nightly-beta.yml`, `triage-*.yml`, `bot-nix-hashes.yml`, `check-bot-scope.yml`, `check-docs.yml`.
- Then remove what referenced them: root `package.json` scripts (`dev:site`, any `sst` use) and the `sst` dev dependency, workspace globs, `turbo.json` entries, `tsconfig.json` references, and `.github/workflows/check*.yml` jobs that build deleted packages. Run `bun install` to update `bun.lock`.
- Keep the check workflows that still apply (`check.yml`, `check-test.yml`, `check-nix.yml`, `check-process-daemon.yml`) and fix them only where they name deleted paths.
- Verify: `bun run check` and the package tests against the baseline in `AGENTS.md` (`function` drops out; every other count unchanged). Search for leftover references with `rg -n 'packages/(web|function|stats)|sdks/vscode|services/|sst'`.
- Mark the section's entries as removed in the inventory, add a `HISTORY.md` entry.
