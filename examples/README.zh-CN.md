# AgentPrismForm 无头集成与零运维自部署示例

> **语言**：[English](./README.md) | **简体中文**

按你的业务部署形态，挑选对应样板直接消费标准 `FormSchema` / `final.html`（零 UI 框架绑定）：

| 示例目录 | 适用场景 | 消费产物 |
|---|---|---|
| [`shadcn-zod-headless/`](./shadcn-zod-headless/README.zh-CN.md) | **Shadcn/UI + Zod v4 极简无头智填**：传入 `z.toJSONSchema()` 与 `createIntakeController()`，60 行代码给自家 Shadcn/Tailwind 表单加上一句话秒填与主权红线 | Zod v4 / 标准 JSON Schema |
| [`custom-renderer-headless/`](./custom-renderer-headless/README.zh-CN.md) | **自定义渲染器（BYO-UI）**：用无头 `@agentprismform/core` 或 `createIntakeController()` 驱动 Shadcn / Tailwind / AntD / Element Plus / Vant | `form.schema.json` / JSON Schema / Zod v4 |
| [`self-host-cloudflare-worker/`](./self-host-cloudflare-worker/README.zh-CN.md) | 零服务器成本部署 `final.html` + HMAC-SHA256 签名 `/api/submit` 转发器到 Cloudflare Workers | `final.html` |
| [`self-host-node-docker/`](./self-host-node-docker/README.zh-CN.md) | 零依赖 Node 20 / Docker 自托管 `final.html` + 本地幂等 JSONL 收件箱 + 可选签名 Webhook | `final.html` |

> 需要官方 **Vue 3 / React 18 / 微信小程序** 宿主接入示例？请查看独立伴生仓库 [`AgentPrismForm-Renderers`](https://github.com/Wangjian-damon/AgentPrismForm-Renderers/tree/main/examples)。

> 提示：执行以下命令即可一键产出全部定稿文件：
> ```bash
> node packages/agent-plugin/bin/form-agent.cjs release-export \
>   --schema packages/templates/schemas/event-registration.schema.json \
>   --theme packages/templates/schemas/event-registration.theme.json \
>   --out-dir ./my-form-release
> ```
