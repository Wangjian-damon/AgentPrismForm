# @agentprismform/agent-plugin

> **Language**: **English** | [简体中文](./README.zh-CN.md)

Zero-dependency AI Agent plugin (CLI + cohesive 8-tool default / 28-tool `--profile full` stdio MCP Server + SEP-1865 MCP App Live Preview + Skill) for deterministic `FormSchema` authoring, atomic patching, governance validation, headless `FormCore` self-testing, host scaffolding (`scaffold-host`), standalone offline HTML export, and real-time conversational / multimodal Agent Intake (`form_intake`).

## Quick Install (One Command via `npx` — Zero Global Install Needed)

```bash
npx @agentprismform/agent-plugin install --host antigravity --scope user --write-mcp
# Also supports --host claude | claude-desktop | cursor | vscode | hermes | all
```

## Run Stdio MCP Server Directly

```bash
# Default compact profile (8 cohesive core tools — >=45% lower tool-schema token overhead)
npx -y @agentprismform/agent-plugin mcp
# Optional legacy/full profile (all 28 granular tools; old tool names remain callable in both profiles)
npx -y @agentprismform/agent-plugin mcp --profile full
```

## Compact Core Tools (8 Default Tools)
- `form_schema` (`snippets | init | set | patch | diff`)
- `form_verify` (`validate | selftest | contract | verify_contract | map_payload`)
- `form_theme_set` & `form_preview_app` (SEP-1865 MCP App interactive preview)
- `form_preview` (`register | html | miniapp`), `form_deliver` (`release_export | scaffold_host`)
- `form_hub` (`ingest | query | export_csv | webhook`), `form_intake` (`start | turn | confirm | enrich | handoff | status | finalize`)

## Legacy Full Tool Groups (28 Tools via `--profile full`)
- **Authoring & Governance (7)**: `form_snippets`, `form_schema_init`, `form_schema_set`, `form_schema_patch`, `form_schema_validate`, `form_schema_diff`, `form_schema_selftest`
- **Theme, Preview & Delivery (6)**: `form_theme_set`, `form_preview_app`, `form_preview_register`, `form_preview_html`, `form_preview_miniapp`, `form_release_export`
- **Contracts & Data Hub (8)**: `form_schema_contract`, `form_contract_verify`, `form_payload_map`, `form_scaffold_host`, `form_hub_ingest`, `form_hub_query`, `form_hub_export_csv`, `form_hub_webhook`
- **Real-Time Agent Intake (7)**: `form_intake_start`, `form_intake_turn`, `form_intake_confirm`, `form_intake_enrich`, `form_intake_handoff`, `form_intake_status`, `form_intake_finalize`

## Links
- [Documentation & Examples](https://github.com/Wangjian-damon/AgentPrismForm)
- [Live Sandbox](https://wangjian-damon.github.io/AgentPrismForm/playground/?lang=en)
