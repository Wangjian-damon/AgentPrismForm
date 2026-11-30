# AgentPrismForm 宿主接入与零运维自部署示例

> **语言**：[English](./README.md) | **简体中文**

根据你的目标运行环境，挑选对应的接入或自部署样板来消费定稿产物（`FormSchema` / `form.bundle.json` / `final.html`）：

| 示例目录 | 适用场景 | 消费产物 |
|---|---|---|
| [`vue3-host-adapter/`](./vue3-host-adapter/README.zh-CN.md) | 嵌入现有 Vue 3 / H5 / App WebView 项目，接管真实短信、上传、地图、中英语言（`zh-CN`/`en-US`）、`customControls` 与提交接口 | `form.bundle.json` 或 `form.schema.json` |
| [`react18-host-adapter/`](./react18-host-adapter/README.zh-CN.md) | 嵌入现有 React 18 / Next.js / Vite Web 应用（支持 `customControls` 与 `renderControl` 覆写控件） | `form.schema.json` + `theme.config.json` |
| [`custom-renderer-headless/`](./custom-renderer-headless/README.zh-CN.md) | **自定义渲染器（BYO-UI）**：仅用无头 `@agentprismform/core` + `@agentprismform/render` 对接 AntD / Element Plus / Vant / Shadcn，或按 `key`/`type` 局部换件 | `form.schema.json` |
| [`miniapp-host-adapter/`](./miniapp-host-adapter/README.zh-CN.md) | 嵌入原生微信小程序，接管 `wx.uploadFile` 与 `wx.chooseLocation` | `form.bundle.json` / `preview-miniapp` |
| [`self-host-cloudflare-worker/`](./self-host-cloudflare-worker/README.zh-CN.md) | 零服务器成本部署 `final.html` + HMAC-SHA256 签名 `/api/submit` 转发器到 Cloudflare Workers | `final.html` |
| [`self-host-node-docker/`](./self-host-node-docker/README.zh-CN.md) | 零依赖 Node 20 / Docker 自托管 `final.html` + 本地幂等 JSONL 收件箱 + 可选签名 Webhook | `final.html` |

> 提示：执行以下命令即可一键产出全部定稿文件：
> ```bash
> node packages/agent-plugin/bin/form-agent.cjs release-export \
>   --schema packages/templates/schemas/event-registration.schema.json \
>   --theme packages/templates/schemas/event-registration.theme.json \
>   --out-dir ./my-form-release
> ```
