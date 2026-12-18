## State

The fork's base branch `local` is upstream v2.2.7, the last version with foreground subagents. Removed so far: hosting, deployment and upstream automation (inventory section 1); the opencode.ai account, Zen/Go provider, watches, usage limits and Go upsell; every self-updater; all telemetry (Sentry, OTLP); the OpenTunnel relay with the desktop pairing dialog (pairing goes through `opencode pair` on the local network); voice through opencode.ai; and the `opencode stats` footer link. The TUI, `run`, mini mode, ACP, the web app's local service-worker updates, the npm plugin update check, config policies and the stats command are kept. The user's decisions so far are in `docs/DECISIONS.md`.

## Next

The user asked for stacked PRs: each step branches from the previous step's branch and its PR targets that branch, until a step needs the user's choice or something blocks.

Next is MCP OAuth (inventory section 3), waiting on the user. Only one of its three ways to register a client uses opencode.ai: CIMD sends `https://opencode.ai/oauth/opencode/client.json` as the client id (`packages/core/src/mcp/oauth.ts:34`, `:546-561`). A configured `client_id` and dynamic client registration work with any server, and the client metadata names `opencode.ai` only as its homepage and logo (`:228-229`). Removing OAuth entirely touches about 110 files and stops remote MCP servers that need a sign-in. Ask the user: remove OAuth entirely, as decided, or drop only CIMD and the opencode.ai branding. Stack the step on `remove-stats-links`.

- After section 3: the hosted-provider step (section 5), which also decides voice (OpenAI, xAI and Google realtime only).
- `bun install` cannot save `bun.lock` in the cloud session; edit it by hand and check with `bun install --frozen-lockfile` (`docs/DECISIONS.md`).
- Verify with `bun run check`, `bun run lint:changed <previous step's branch>`, and the tests against the counts in `AGENTS.md` (in `packages/app` run `bun run test`, which includes `test:browser`); account for every deleted test.
