## State

The fork's base branch `local` is upstream v2.2.7, the last version with foreground subagents. Removed so far: hosting, deployment and upstream automation (inventory section 1); the opencode.ai account, Zen/Go provider, watches, usage limits and Go upsell (most of section 3); and every self-updater (most of section 4). The TUI, `run`, mini mode, ACP and the web app's local service-worker updates are kept. Telemetry, pairing, the rest of section 3, hosted providers and hosted tools are still in place.

## Next

The user asked for stacked PRs: each step branches from the previous step's branch and its PR targets that branch, until a step needs the user's choice or something blocks. Order: `remove-telemetry`, `remove-remote-pairing`, then the rest of section 3, where the user decides item by item.

Next is `remove-telemetry` (type `refactor`, inventory section 4).

- Sentry, to remove: `packages/desktop/src/renderer/startup/sentry.ts` and its call in `packages/desktop/src/renderer/index.tsx:11,23`; the web app's use in `packages/app/src/app.tsx` and `packages/app/src/entry.tsx`; the source-map upload in `packages/app/vite.config.ts:9`; the crash page's Report button (`sentry.capture` and `sentry.loaded` in `packages/app/src/shell/errors/machine.ts` and `error.tsx`, with their tests in `machine.test.ts`); `@sentry/solid` and `@sentry/vite-plugin` in `packages/app/package.json`, `packages/desktop/package.json` and the root catalog. Sentry only runs in builds made with `VITE_SENTRY_DSN`, so behaviour of fork builds does not change. Check `packages/desktop/src/renderer/html.test.ts` and `packages/desktop/README.md:47`.
- The crash page's feedback link to `https://opencode.ai/desktop-feedback` (`packages/app/src/shell/errors/error.tsx`) and its Discord link (`error.page.report.discord`): ask the user whether to drop them or point them at the fork's GitHub issues.
- OTLP export (`packages/util/src/observability/otlp.ts`, `packages/util/src/observability.ts:22-23`, `packages/cli/src/index.ts:151-152`) only runs when the user sets `OTEL_EXPORTER_OTLP_ENDPOINT`, so it can serve a local collector. Ask the user whether to keep it before removing it.
- `bun install` cannot save `bun.lock` in the cloud session; edit it by hand and check with `bun install --frozen-lockfile` (`docs/DECISIONS.md`, "Gotcha: `bun install` and the `ghostty-web` download").
- Verify with `bun run check`, `bun run lint:changed <previous step's branch>`, and the tests against the baseline in `AGENTS.md`; account for every deleted test.
