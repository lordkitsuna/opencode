## State

The fork's base branch `local` is upstream v2.2.7, the last version with foreground subagents. Removed so far: hosting, deployment and upstream automation (inventory section 1); the opencode.ai account, Zen/Go provider, watches, usage limits and Go upsell; every self-updater; all telemetry (Sentry, OTLP); and the OpenTunnel relay with the desktop pairing dialog (pairing goes through `opencode pair` on the local network). The TUI, `run`, mini mode, ACP, the web app's local service-worker updates, the npm plugin update check, config policies and the stats command are kept. The user's decisions so far are in `docs/DECISIONS.md`.

## Next

The user asked for stacked PRs: each step branches from the previous step's branch and its PR targets that branch, until a step needs the user's choice or something blocks.

Next is `remove-hosted-voice` (type `refactor`, inventory section 3): voice input sent to opencode inference (`packages/core/src/voice.ts:137`). Check what still calls it in the TUI and web GUI before removing.

- Then, one PR each: MCP OAuth (`packages/core/src/mcp/oauth.ts`; client metadata hosted on opencode.ai) and the stats command's opencode.ai links (`packages/cli/src/commands/handlers/stats.ts:120,131`).
- `bun install` cannot save `bun.lock` in the cloud session; edit it by hand and check with `bun install --frozen-lockfile` (`docs/DECISIONS.md`).
- Verify with `bun run check`, `bun run lint:changed <previous step's branch>`, and the tests against the counts in `AGENTS.md` (in `packages/app` run `bun run test`, which includes `test:browser`); account for every deleted test.
