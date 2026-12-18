## State

The fork's base branch `local` is upstream v2.2.7, the last version with foreground subagents. Removed so far: hosting, deployment and upstream automation (inventory section 1); the opencode.ai account, Zen/Go provider, watches, usage limits and Go upsell; every self-updater; and all telemetry (Sentry, OTLP). The TUI, `run`, mini mode, ACP, the web app's local service-worker updates, the npm plugin update check, config policies and the stats command are kept. The user's decisions so far are in `docs/DECISIONS.md`.

## Next

The user asked for stacked PRs: each step branches from the previous step's branch and its PR targets that branch, until a step needs the user's choice or something blocks.

Next is `remove-remote-pairing` (type `refactor`, inventory section 3): remove the OpenTunnel relay and keep pairing on the local network (user decision, `docs/DECISIONS.md`).

- Relay: `packages/cli/src/services/remote-tunnel.ts`, its use in `packages/cli/src/server-process.ts:19,198`, `packages/cli/src/services/service-config.ts:9,264` (a service setting that turns the tunnel on; existing service configs that set it must still load), and `packages/cli/src/commands/handlers/pair.ts:9,131`; the `@opentunnel/client` dependency (`packages/cli/package.json:42`, `bunfig.toml:5`) and the route validation test in `packages/cli/test/service.test.ts:2`.
- Desktop pairing plugin: `packages/gui-plugins/src/pairing/` treats the server's HTTPS URL as the remote-access address (`remote.ts`); remove the remote-access switch and display from `page.tsx`, `machine.ts`, `main.ts`, `main-machine.ts` and `contract.ts`, and keep LAN pairing codes. The `packages/gui-plugins/README.md` pairing example is checked by `sdk-docs` (`bun run lint`); keep it in step with the code.
- Then the rest of section 3: hosted voice (`packages/core/src/voice.ts:137`), MCP OAuth (`packages/core/src/mcp/oauth.ts`), and the stats command's opencode.ai links (`packages/cli/src/commands/handlers/stats.ts:120,131`), one PR each.
- `bun install` cannot save `bun.lock` in the cloud session; edit it by hand and check with `bun install --frozen-lockfile` (`docs/DECISIONS.md`).
- Verify with `bun run check`, `bun run lint:changed <previous step's branch>`, and the tests against the counts in `AGENTS.md`; account for every deleted test.
