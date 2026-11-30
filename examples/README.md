# AgentPrismForm Integration & Self-Hosting Examples

> **Language**: **English** | [简体中文](./README.zh-CN.md)

Pick the starter that matches how you want to ship your finalized `FormSchema` / `form.bundle.json` / `final.html`:

| Example | Use Case | Consumed Artifact |
|---|---|---|
| [`vue3-host-adapter/`](./vue3-host-adapter/) | Embed into an existing Vue 3 / H5 / App WebView project with custom SMS, upload, map, locale (`en-US`/`zh-CN`), `customControls` & submit API | `form.bundle.json` or `form.schema.json` |
| [`react18-host-adapter/`](./react18-host-adapter/) | Embed into an existing React 18 / Next.js / Vite Web app with `customControls` & `renderControl` | `form.schema.json` + `theme.config.json` |
| [`custom-renderer-headless/`](./custom-renderer-headless/) | **Bring Your Own UI**: Build a 100% custom renderer on `@agentprismform/core` + `@agentprismform/render` (AntD / Element Plus / Shadcn / Tailwind) or swap single widgets | `form.schema.json` |
| [`miniapp-host-adapter/`](./miniapp-host-adapter/) | Embed into a native WeChat Miniapp with `wx.uploadFile` & `wx.chooseLocation` | `form.bundle.json` / `preview-miniapp` |
| [`self-host-cloudflare-worker/`](./self-host-cloudflare-worker/) | Deploy `final.html` + signed `/api/submit` Webhook forwarder on Cloudflare Workers (free tier friendly) | `final.html` |
| [`self-host-node-docker/`](./self-host-node-docker/) | Self-host `final.html` + local JSONL inbox + optional HMAC Webhook forwarder via Node 20 or Docker | `final.html` |

> Tip: Generate all required artifacts in one step with:
> ```bash
> node packages/agent-plugin/bin/form-agent.cjs release-export \
>   --schema packages/templates/schemas/event-registration.en.schema.json \
>   --theme packages/templates/schemas/event-registration.en.theme.json \
>   --out-dir ./my-form-release
> ```
