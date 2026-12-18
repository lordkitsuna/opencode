## State

The fork's base branch `local` is upstream v2.2.7, the last version with foreground subagents. Hosting, deployment and upstream's release and triage automation are removed (inventory section 1); `bun run check` and every package's tests still match the baseline in `AGENTS.md`. The TUI, `run`, mini mode and ACP are kept (inventory section 2). opencode.ai services, hosted providers and hosted tools are still in place.

## Next

Inventory sections 3 and 4 (opencode.ai services, updates, telemetry) are too large for one PR, so they go in this order, one branch and PR each: `remove-opencode-account`, `remove-updater`, `remove-telemetry`, `remove-remote-pairing`, then the rest of section 3 (opencode voice, stats links, MCP OAuth metadata, managed policy, `.well-known` config, integrations), where the user decides item by item.

Next is `remove-opencode-account` (type `refactor`): the opencode.ai Console account, the opencode provider (Zen/Go), server-side watches, usage limits and the Go upsell, in every package.

- Core: `packages/core/src/console-access.ts`, `packages/core/src/usage-limits.ts` (Console budgets and Go allowance, its only caller of `ConsoleAccess`), `packages/core/src/plugin/provider/opencode.ts`, `packages/core/src/plugin/provider/opencode-watches.ts`, and their registration (`packages/core/src/instance.ts`, the provider plugin list). Check `packages/core/src/session/to-session-error.ts` for usage-limit errors.
- `@opencode/ai`: `packages/ai/src/providers/opencode*` and the usage-limit case in `packages/ai/src/provider-error.ts` (keep any generic rate-limit handling that local servers also use).
- API: `packages/schema/src/usage-limits.ts`, `packages/protocol/src/groups/usage.ts` (experimental route `/api/experimental/usage/limits`; experimental routes are removed without aliases), `packages/server/src/handlers/usage.ts`. Then run `bun run generate` in `packages/client` and commit the regenerated files; `packages/client/src/solid/data.ts` uses the route.
- Web GUI: `packages/app/src/usage/`, `packages/app/src/providers/connect/{go-upsell-hero*,usage-exceeded,chatgpt-usage-limit*}`, `packages/app/src/session/usage-exceeded-dialogs*`, their i18n keys in `packages/app/src/runtime/i18n/*.ts`, the e2e mocks (`packages/app/e2e/utils/mock-{api,server}.ts`).
- TUI: `packages/tui/src/component/{dialog-go-upsell,go-upsell-art,usage}.tsx`, `packages/tui/src/feature-plugins/sidebar/limit.tsx`, `packages/tui/src/util/usage-limits.ts`, and their callers in `packages/tui/src/component/prompt/index.tsx` and `packages/tui/src/routes/session/index.tsx`.
- `packages/session-ui/src/timeline/{projection.ts,session-timeline-row.tsx}` render usage-limit rows: check whether anything local still produces them.
- Tests for removed code go with it; never weaken tests of code that stays. Verify with `bun run check` and the tests against the baseline. Expect counts to drop only by the deleted tests, and list them in the PR.
