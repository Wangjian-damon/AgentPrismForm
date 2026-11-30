# @agentprismform/agent-plugin（AI Agent 表单插件）

> **语言**：[English](./README.md) | **简体中文**

零外部依赖的 AI Agent 表单插件（CLI + 20 工具 stdio MCP Server + Skill），支持 `FormSchema` 确定性创作、无头自测、一键脚手架注入宿主工程（`scaffold-host`）、SSE 1 秒热刷新预览与定稿单文件 HTML 导出（原生支持 `zh-CN` / `en-US` 双语切换）。

## 一条命令免全局安装接入 AI 宿主（Antigravity / DeepSeek-Harness / Claude Code / Cursor）

```bash
npx @agentprismform/agent-plugin install --host antigravity --scope user --write-mcp
# 也支持 --host deepseek-harness | claude | cursor | all
```
