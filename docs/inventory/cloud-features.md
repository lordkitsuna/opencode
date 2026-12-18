# Cloud features inventory (base: upstream v2.2.7)

What this fork removes to become local-inference only, with evidence. Paths are
relative to the repository root, lines as of v2.2.7 (`fedc6f208a`). Each entry
names the step that removes it (see `PROGRESS.md` and the PR list). "Verified"
means read in the code; "inferred" means concluded from names or comments only.

## Kept on purpose

| Area                       | Why                                                                                                                                                                                          | Evidence                                                                                                                                                                                    |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Foreground subagents       | The reason for basing on 2.2.7: the subagent tool blocks until the child finishes unless `background: true` is passed. Removed upstream in v2.3.0 (upstream PR 63382, upstream issue 64073). | `packages/core/src/tool/plugin/subagent.ts:44-61`, `:200-243` (verified)                                                                                                                    |
| Desktop app (Electron)     | User choice. It ships the CLI binary as a sidecar and runs `opencode serve`, so `packages/cli` stays as the server entry.                                                                    | `packages/desktop/electron-builder.config.ts:104-110`, `packages/desktop/src/main/service/background-service.ts:69` (verified)                                                              |
| Web GUI                    | User choice: `packages/app`, `packages/ui`, `packages/session-ui`, `packages/gui-plugins`. Only its hosted deployment goes.                                                                  | `sst.config.ts` deploys `packages/app` as `beta.opencode.ai` (verified)                                                                                                                     |
| TUI, `run`, mini mode, ACP | Kept on review; local, and the CLI is built around them.                                                                                                                                     | `packages/tui`, `packages/cli/src/{run,acp}/`, `packages/cli/src/mini.ts` (verified)                                                                                                        |
| Local providers            | Ollama, LM Studio, vLLM, `local`, plus the generic OpenAI- and Anthropic-compatible protocols so any local server works.                                                                     | `packages/core/src/plugin/provider/{ollama,lmstudio,vllm,local}.ts`, `packages/ai/src/providers/{openai-compatible,openai-compatible-responses,anthropic-compatible}.ts` (verified present) |
| `webfetch` tool            | Fetches a URL the model names; no vendor service behind it.                                                                                                                                  | `packages/core/src/tool/plugin/webfetch.ts` (verified)                                                                                                                                      |

## 1. Deployment, hosting and repo automation (step `remove-deploy-infra`): removed

All removed in step `remove-deploy-infra`:

- SST app on Cloudflare/PlanetScale: `sst.config.ts`, `infra/`, and the generated `sst-env.d.ts` files in every package.
- Hosted services: `services/{site,share,update,files}` (website and docs, share tombstone, update metadata, file distribution).
- `packages/web` (Astro docs site), `packages/function` (GitHub-app token exchange Worker), `packages/stats` (stats site and Workers).
- `salesforce/` (console signup metadata) and `sdks/vscode` (VS Code extension).
- Upstream's GitHub automation: deploy, release, nightly, triage and bot workflows; the release scripts in `.github/release/` and `script/release.ts`; `.github/nix-hashes/`; `.github/CODEOWNERS`; the site translator agent `.opencode/agent/translator.md`.
- Root `package.json`: `dev:stats` and `dev:site` scripts, the `services/*` and `packages/stats/*` workspaces, `sst`, and catalog entries nothing uses any more.

Correction to the first inventory: `strobe.json` and `@hona/strobe` are a local benchmark harness, not a hosted service. They stay.

Left for later: `packages/cli/script/schema.ts` generated the config JSON schema that the docs site published under `SchemaURL` (on opencode.ai). It now has no caller; decide with the section 3 leftovers whether to keep it with a local schema URL.

## 2. TUI: kept

The first inventory planned a `remove-tui` step. The TUI, `opencode run`, the inline "mini" mode and ACP are kept instead (see `docs/DECISIONS.md`, "TUI kept"). The cloud features inside the TUI are listed in the sections below with the feature they belong to.

## 3. opencode.ai account and services (steps `remove-opencode-account`, `remove-remote-pairing`, then item by item)

Removed in step `remove-opencode-account`:

- Console account access (`packages/core/src/console-access.ts`) and the opencode provider plugin with its device login, Console-delivered skills, instructions and web search (`packages/core/src/plugin/provider/opencode.ts`), server-side watches (`opencode-watches.ts`), and the `OPENCODE_DISABLE_FREE_MODELS` filter in `packages/core/src/model.ts`.
- Usage limits end to end: `packages/core/src/usage-limits.ts`, `packages/schema/src/usage-limits.ts`, the experimental route `/api/experimental/usage/limits` (protocol group, server handler, regenerated client, `packages/client/src/solid/data.ts`), the web GUI's Usage dialog and model usage labels (`packages/app/src/usage/`), and the TUI's `/usage` dialog, sidebar limit and prompt label.
- The Go upsell and limit dialogs: web GUI (`go-upsell-hero*`, `usage-exceeded*`, `go-limit-tray`, and the ChatGPT usage-limit dialog that shared the hook) and TUI (`dialog-go-upsell`, `go-upsell-art`, the free-limit notice).
- Producing the `provider.free-limit`, `provider.go-limit`, `provider.budget-limit` and `provider.model-budget-limit` session errors in `packages/core/src/session/to-session-error.ts`, and their special rendering in the TUI and `packages/session-ui`. The types stay in the session error schema; see `docs/DECISIONS.md`.

Left for the provider step (section 5): `@opencode/ai`'s opencode adapter (`packages/ai/src/providers/opencode*`, still used by `system-one` decision-protocol tests), the `opencode` and `opencode-go` ids special-cased in model lists and sorting (for example `packages/tui/src/component/model-options.tsx:27`, `packages/tui/src/mini/footer.command.tsx:1128`, `packages/app/src/providers/models/unpaid.tsx`), the ChatGPT messages in `to-session-error.ts`, and the opencode-specific codes in `packages/ai/src/provider-error.ts:94-96`.

Decided by the user (2026-12-18):

- Remove: hosted voice through opencode inference (`packages/core/src/voice.ts:137`); MCP OAuth's opencode.ai parts, CIMD and the opencode.ai homepage and logo in its client metadata (`packages/core/src/mcp/oauth.ts`; OAuth itself stays, user decision); the OpenTunnel relay for remote pairing (`packages/cli/src/services/remote-tunnel.ts:3-70`).
- Keep: pairing on the local network (`packages/cli/src/commands/handlers/pair.ts`, `packages/gui-plugins/src/pairing/`, without the relay); managed policy and `.well-known` config (`packages/core/src/managed-policy.ts`, `packages/core/src/wellknown.ts`); the stats command, minus its opencode.ai links (`packages/cli/src/commands/handlers/stats.ts:120,131`).

Removed in step `remove-remote-pairing`: the OpenTunnel relay (`remote-tunnel.ts`, the server's remote URLs, the service's `remote` setting and `opencode pair --remote`), the `@opentunnel/client` dependency, and the desktop pairing dialog with its remote-access switch (`packages/gui-plugins/src/pairing/`: `remote.ts`, `copy-machine.ts`, the dialog in `page.tsx`, and the service commands in `main.ts`). The desktop page keeps "Keep screen active" and points at `opencode pair`.

Removed in step `remove-hosted-voice`: GPT-Live through opencode.ai with an OpenCode Console connection (`packages/core/src/voice.ts`). Voice itself stays for now: it talks to OpenAI, xAI and Google with the server's own keys, so it goes with the hosted providers (section 5).

Removed in step `remove-stats-links`: the `opencode.ai` footer of `opencode stats`.

Removed in step `remove-mcp-cimd`: MCP OAuth's client registration through opencode.ai's client metadata document (CIMD), and `client_uri`/`logo_uri` on opencode.ai. Logins use a configured `client_id` or register dynamically.

- Not yet decided: integrations (OAuth connections, `packages/core/src/integration.ts`, `packages/server/src/handlers/integration.ts`). Most of them belong to hosted providers and go with section 5; look at what is left then.

## 4. Updates and telemetry (steps `remove-updater`, `remove-telemetry`)

Removed in step `remove-updater`:

- CLI: the updater service (version checks against opencode.ai, npm, Homebrew and WinGet; installs through the opencode.ai install script and package managers), the `upgrade`/`update` command, and the background check the default command ran every ten minutes. Install-method detection and removal moved to `packages/cli/src/services/installation.ts`, unchanged, for `opencode uninstall`.
- TUI: the update notice on the home screen, the `/update` dialog, and the "run opencode to use vX" exit message.
- Server and API: the ephemeral `installation.updated` and `installation.update-available` events and the server hooks that sent them (no production code called them).
- Desktop: the updater plugin's main side (electron-updater), its window actions, the Updates titlebar pill and the check/install buttons on the crash page, the What's New dialog (it fetched `https://opencode.ai/changelog.json`), the beta notes built from upstream's GitHub history, the release-notes setting, the `@opencode/plugin/gui/updater` contract, the update feeds in `packages/desktop/electron-builder.config.ts` and the `app-update.yml` that `script/pack.ts` wrote, and the `electron-updater` dependency with its patch.

Kept: the web app's own update flow (`packages/gui-plugins/src/updater/web*.ts`). It finds a newer build of the web app that the local server's service worker serves, so it never leaves the machine. Existing configs with `update` or `autoupdate` still load; nothing reads those keys now.

Left over, harmless: `packages/desktop/electron-builder.config.ts` still excludes parts of `ajv`, `js-yaml` and `@zip.js/zip.js` from the package; those rules were written for electron-updater's dependencies and now match little or nothing.

Removed in step `remove-telemetry`:

- Sentry in the web app and desktop app: initialisation (`packages/app/src/entry.tsx`, `packages/desktop/src/renderer/startup/sentry.ts`), the error boundary's capture (`packages/app/src/app.tsx`), the source-map upload (`packages/app/vite.config.ts`), the crash page's Report button, and the `@sentry/solid` and `@sentry/vite-plugin` dependencies.
- OTLP trace and log export (`packages/util/src/observability/otlp.ts`) and the OpenTelemetry dependencies. `Observability.layer` now builds only the local file loggers.
- The crash page's link now goes to the fork's GitHub issues instead of `opencode.ai/desktop-feedback` and Discord.

Kept by the user's decision: the daily npm plugin update check (`packages/core/src/plugin/update.ts:9`); it only checks the npm registry for plugins the user installed from npm.

Still open:

| Item                                    | Evidence                                                                                                                                                                                                          |
| --------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Desktop build downloads a published CLI | `packages/desktop/script/build.ts:9` and `packages/desktop/README.md` ("Build"): without a local `packages/cli/dist`, `dev` downloads upstream's published dev CLI (verified by comment; build time, not runtime) |

## 5. Hosted model providers and catalog (step `local-providers-only`)

| Item                                         | Evidence                                                                                                                                                                                                                                                                                                                                                                                    |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ~45 hosted vendor adapters in `@opencode/ai` | `packages/ai/src/providers/` (alibaba, amazon-bedrock, anthropic, azure, baseten, cerebras, cloudflare-_, cohere, deepinfra, deepseek, digitalocean, fireworks, google, google-vertex_, groq, meta, minimax, mistral, moonshot, openai, openrouter, togetherai, venice, vercel-ai-gateway, xai, zai, ...) and media vendors (assemblyai, cartesia, deepgram, elevenlabs, runway) (verified) |
| ~30 hosted provider plugins in core          | `packages/core/src/plugin/provider/` (amazon-bedrock, azure, cerebras, chatgpt, claude-agent, cloudflare-\*, databricks, digitalocean, github-copilot, gitlab, google-vertex, kilo, llmgateway, modal, neon, nvidia, openai, opencode, openrouter, poe, sap-ai-core, snowflake-cortex, xai, zenmux) (verified)                                                                              |
| Vendor login flows                           | `packages/core/src/github-copilot/`, `packages/core/src/modal/`, `packages/core/src/oauth/`, OpenAI OAuth callback server (tested in `packages/server/test/fetch.test.ts`) (verified)                                                                                                                                                                                                       |
| models.dev catalog fetched from opencode.ai  | `packages/core/src/models-dev.ts:494` (`https://models.opencode.ai`), `packages/core/src/plugin/models-dev.ts`, bundled `packages/core/src/models-dev/snapshot.txt` (verified). Plan: no network fetch; local models come from provider discovery and config.                                                                                                                               |

## 6. Hosted tools (step `remove-cloud-tools`)

| Item                                                      | Evidence                                                                                                                                                                                                                                                       |
| --------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Web search via Exa, Firecrawl, Parallel, Tavily, TinyFish | `packages/core/src/plugin/websearch/{exa,firecrawl,parallel,tavily,tinyfish}.ts` endpoints at lines 9-11 (verified); `packages/core/src/websearch.ts`, `packages/core/src/tool/plugin/websearch.ts`                                                            |
| Image generation, speech, transcription, video            | `packages/core/src/tool/plugin/image-generate.ts`, `packages/core/src/image.ts`, `packages/core/src/voice.ts`, `packages/ai/src/{image,speech,transcription,video,media}*.ts` (verified present; whether any local backend uses them is to check in that step) |
| Figma plugin                                              | `packages/plugins/figma` (verified)                                                                                                                                                                                                                            |
| Workspaces (remote placement)                             | `packages/core/src/workspace.ts`, `packages/core/src/workspace/driver.ts` (inferred; AGENTS.md says explicit workspace identity is reserved for future placement)                                                                                              |

## Not cloud (looked at, kept)

- `$schema` URLs on `opencode.ai` in theme JSON files (`packages/ui/src/theme/themes/*.json`, `packages/tui/src/theme/assets/*.json`): editor hints only.
- `packages/core/src/schedule.ts`: local schedules per location.
- Git reference/repository caches (`packages/core/src/reference.ts`, `repository-cache.ts`): local git work.
