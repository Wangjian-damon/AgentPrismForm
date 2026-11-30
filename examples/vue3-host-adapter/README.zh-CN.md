# Vue 3 宿主接入示例

> **语言**：[English](./README.md) | **简体中文**

演示如何在现有 Vue 3 / H5 / App WebView 项目中消费 `release-export` 或 `scaffold-host` 产出的 `form.bundle.json`，注入 `MODERN_LOCALE_KEY`（`zh-CN`/`en-US`）与 `customControls`，并接管真实短信、文件上传、地图选点与提交接口。

```bash
# 方式 A：从本地克隆的 AgentPrismForm 直接安装已预编译包（当下立即可用）
npm install --install-links ../AgentPrismForm/packages/core ../AgentPrismForm/packages/render ../AgentPrismForm/packages/render-task ../AgentPrismForm/packages/render-ui ../AgentPrismForm/packages/render-vue

# 方式 B：从 npm 官方源安装（发布后可用）
npm install @agentprismform/core @agentprismform/render @agentprismform/render-task @agentprismform/render-vue @agentprismform/render-ui
```
