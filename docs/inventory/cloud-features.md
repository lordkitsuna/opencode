# Cloud features inventory (base: upstream v2.2.7)

What this fork removes to become local-inference only, with evidence. Paths are
relative to the repository root, lines as of v2.2.7 (`fedc6f208a`). Each entry
names the step that removes it (see `PROGRESS.md` and the PR list). "Verified"
means read in the code; "inferred" means concluded from names or comments only.

## Kept on purpose

| Area                   | Why                                                                                                                                                                                          | Evidence                                                                                                                                                                                    |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Foreground subagents   | The reason for basing on 2.2.7: the subagent tool blocks until the child finishes unless `background: true` is passed. Removed upstream in v2.3.0 (upstream PR 63382, upstream issue 64073). | `packages/core/src/tool/plugin/subagent.ts:44-61`, `:200-243` (verified)                                                                                                                    |
| Desktop app (Electron) | User choice. It ships the CLI binary as a sidecar and runs `opencode serve`, so `packages/cli` stays as the server entry.                                                                    | `packages/desktop/electron-builder.config.ts:104-110`, `packages/desktop/src/main/service/background-service.ts:69` (verified)                                                              |
| Web GUI                | User choice: `packages/app`, `packages/ui`, `packages/session-ui`, `packages/gui-plugins`. Only its hosted deployment goes.                                                                  | `sst.config.ts` deploys `packages/app` as `beta.opencode.ai` (verified)                                                                                                                     |
| Local providers        | Ollama, LM Studio, vLLM, `local`, plus the generic OpenAI- and Anthropic-compatible protocols so any local server works.                                                                     | `packages/core/src/plugin/provider/{ollama,lmstudio,vllm,local}.ts`, `packages/ai/src/providers/{openai-compatible,openai-compatible-responses,anthropic-compatible}.ts` (verified present) |
| `webfetch` tool        | Fetches a URL the model names; no vendor service behind it.                                                                                                                                  | `packages/core/src/tool/plugin/webfetch.ts` (verified)                                                                                                                                      |

## 1. Deployment, hosting and repo automation (step `remove-deploy-infra`)

| Item                                                                               | Evidence                                                                                                                              |
| ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| SST app on Cloudflare/PlanetScale                                                  | `sst.config.ts:3-30`, `sst-env.d.ts`, `infra/{app,stage,stats,webapp}.ts` (verified)                                                  |
| Hosted services: website/docs, share tombstone, update metadata, file distribution | `services/README.md` table; `services/{site,share,update,files}` (verified)                                                           |
| Docs site (Astro Starlight)                                                        | `packages/web` (verified)                                                                                                             |
| GitHub-app token exchange Worker                                                   | `packages/function/src/api.ts:12-20` (verified)                                                                                       |
| Stats site and sync Workers                                                        | `packages/stats/README.md` (verified)                                                                                                 |
| Salesforce metadata for console signups                                            | `salesforce/README.md` (verified)                                                                                                     |
| VS Code extension                                                                  | `sdks/vscode` (verified; user dropped it)                                                                                             |
| Deploy, release, triage and bot workflows                                          | `.github/workflows/{deploy*,release*,nightly-beta,triage-*,bot-nix-hashes,check-bot-scope}.yml` (verified by name; contents inferred) |
| Strobe hosted-preview config                                                       | `strobe.json` (inferred from contents)                                                                                                |

## 2. TUI (step `remove-tui`)

User dropped the terminal UI. The CLI imports it in several places, so the CLI
has to be carved, not just the package deleted (verified):

- `packages/cli/src/commands/handlers/default.ts:3` (`run` from `@opencode/tui`: the default command starts the TUI)
- `packages/cli/src/commands/handlers/mini.ts`, `packages/cli/src/run/{run,noninteractive}.ts`
- `packages/cli/src/acp/tool.ts:4`, `packages/cli/src/commands/handlers/plugin/list.ts:14`, `packages/cli/src/commands/handlers/auth/form.ts:4`
- `packages/cli/src/services/update-preflight.tsx:7-9`, `packages/cli/src/config/migrate.ts:3`
- `packages/cli/dev/vite.ts`, `packages/cli/test/import-boundaries.test.ts`

Open question for that step: whether `opencode run` (non-interactive) is kept
without the TUI renderer.

## 3. opencode.ai account and services (step `remove-opencode-cloud`)

| Item                                            | Evidence                                                                                                                                        |
| ----------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Console account / org login                     | `packages/core/src/console-access.ts:5` (`https://opencode.ai/console`) (verified)                                                              |
| opencode provider (Zen/Go), its auth and org    | `packages/core/src/plugin/provider/opencode.ts:49-53`, `packages/ai/src/providers/opencode*` (verified)                                         |
| Server-side "watches"                           | `packages/core/src/plugin/provider/opencode-watches.ts` (verified)                                                                              |
| Usage limits / budgets from the console         | `packages/core/src/usage-limits.ts` (`GET /api/policies/current-budgets`), `packages/tui/src/util/usage-limits.ts` (verified)                   |
| Go upsell dialog                                | `packages/tui/src/component/dialog-go-upsell.tsx` (verified; goes with the TUI)                                                                 |
| Hosted voice via opencode inference             | `packages/core/src/voice.ts:137` (verified)                                                                                                     |
| MCP OAuth client metadata hosted on opencode.ai | `packages/core/src/mcp/oauth.ts:34`, `:228-229` (verified). Remote MCP OAuth as a whole is a separate decision.                                 |
| Remote pairing through OpenTunnel               | `packages/cli/src/services/remote-tunnel.ts:3-70`, `packages/cli/src/commands/handlers/pair.ts`, `packages/gui-plugins/src/pairing/` (verified) |
| Stats command (links opencode.ai)               | `packages/cli/src/commands/handlers/stats.ts:120,131` (verified)                                                                                |
| Managed policy / `.well-known` remote config    | `packages/core/src/managed-policy.ts`, `packages/core/src/wellknown.ts` (inferred: organisation policy from connected accounts)                 |
| Integrations (OAuth connections)                | `packages/core/src/integration.ts`, `packages/server/src/handlers/integration.ts` (inferred)                                                    |

## 4. Updates and telemetry (step `remove-opencode-cloud`)

| Item                          | Evidence                                                                                                                                                                              |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CLI self-updater              | `packages/cli/src/services/updater.ts:283-284` (`opencode.ai/update/api/...`), `:483-484` (`curl opencode.ai/v2/install`); `packages/cli/src/commands/handlers/upgrade.ts` (verified) |
| Daily npm plugin update check | `packages/core/src/plugin/update.ts:9` (verified; npm registry, not opencode.ai: decide in that step whether to keep)                                                                 |
| Desktop updater feed          | `packages/desktop/electron-builder.config.ts:224,243`; `packages/gui-plugins/src/updater/` (verified)                                                                                 |
| OTLP trace/log export         | `packages/util/src/observability/otlp.ts:30,74-80`, `packages/util/src/observability.ts` (verified; only active when configured, so may be kept as opt-in: decide in that step)       |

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
