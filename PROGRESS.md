## State

The fork's base branch `local` is upstream v2.2.7, the last version with foreground subagents. Removed so far: hosting, deployment and upstream automation (inventory section 1); the opencode.ai account, Zen/Go provider, watches, usage limits and Go upsell; every self-updater; all telemetry (Sentry, OTLP); the OpenTunnel relay with the desktop pairing dialog (pairing goes through `opencode pair` on the local network); voice through opencode.ai; the `opencode stats` footer link; and MCP OAuth's opencode.ai client metadata (OAuth itself stays). The TUI, `run`, mini mode, ACP, the web app's local service-worker updates, the npm plugin update check, config policies and the stats command are kept. The user's decisions so far are in `docs/DECISIONS.md`.

## Next

The user asked for stacked PRs: each step branches from the previous step's branch and its PR targets that branch, until a step needs the user's choice or something blocks.

Section 3 is done apart from integrations, which wait for section 5. Next is the hosted-provider step (inventory section 5): keep Ollama, LM Studio, vLLM, `local` and the generic OpenAI- and Anthropic-compatible protocols, and drop every hosted vendor with its logins (user decision). Before starting, ask the user about the pieces that only work with hosted vendors: voice (OpenAI, xAI and Google realtime only), integrations (`packages/core/src/integration.ts`) and the hosted tools (section 6: web search, images, speech). Plan it as several PRs.

- `bun install` cannot save `bun.lock` in the cloud session; edit it by hand and check with `bun install --frozen-lockfile` (`docs/DECISIONS.md`).
- Verify with `bun run check`, `bun run lint:changed <previous step's branch>`, and the tests against the counts in `AGENTS.md` (in `packages/app` run `bun run test`, which includes `test:browser`); account for every deleted test.
