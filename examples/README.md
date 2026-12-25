# AgentPrismForm Headless & Self-Hosting Examples

> **Language**: **English** | [简体中文](./README.zh-CN.md)

Pick the starter that matches how you want to run your `FormSchema` / `final.html` with zero UI framework lock-in:

| Example | Use Case | Consumed Artifact |
|---|---|---|
| [`shadcn-zod-headless/`](./shadcn-zod-headless/) | **Shadcn/UI + Zod v4 (100% Headless AI Intake)**: Pass `z.toJSONSchema()` into `createIntakeController()` to add 1ms natural-language multi-field fill to your own Shadcn/Tailwind components | Zod v4 / Standard JSON Schema |
| [`react-hook-form-shadcn/`](./react-hook-form-shadcn/) | **React Hook Form + Shadcn/UI + Zod v4**: Sync verified & inferred AI intake values directly into `useForm().setValue()` while enforcing human-only Sovereign Red Lines | Zod v4 + React Hook Form |
| [`vue3-element-vant-intake/`](./vue3-element-vant-intake/) | **Vue 3 + Element Plus / Vant (Headless Bridge)**: Bind `createIntakeController()` to reactive Vue 3 form state in ~30 lines with zero UI lock-in | Standard JSON Schema / FormSchema |
| [`antd-v5-intake/`](./antd-v5-intake/) | **Ant Design v5 + `Form.useForm()`**: Drop AI voice/text auto-fill and provenance badges onto an existing AntD v5 enterprise form | Standard JSON Schema / FormSchema |
| [`custom-renderer-headless/`](./custom-renderer-headless/) | **Bring Your Own UI**: Drive Shadcn, Tailwind, AntD, Element Plus, or Vant with `@agentprismform/core` or `createIntakeController()` | `form.schema.json` / JSON Schema / Zod v4 |
| [`self-host-cloudflare-worker/`](./self-host-cloudflare-worker/) | Deploy `final.html` + signed `/api/submit` Webhook forwarder on Cloudflare Workers (free tier friendly) | `final.html` |
| [`self-host-node-docker/`](./self-host-node-docker/) | Self-host `final.html` + local JSONL inbox + optional HMAC Webhook forwarder via Node 20 or Docker | `final.html` |

> Looking for official drop-in **Vue 3 / React 18 / WeChat Miniapp** adapter examples? See the companion repository [`AgentPrismForm-Renderers`](https://github.com/Wangjian-damon/AgentPrismForm-Renderers/tree/main/examples).

> Tip: Generate all finalized artifacts in one step with:
> ```bash
> node packages/agent-plugin/bin/form-agent.cjs release-export \
>   --schema packages/templates/schemas/event-registration.en.schema.json \
>   --theme packages/templates/schemas/event-registration.en.theme.json \
>   --out-dir ./my-form-release
> ```
