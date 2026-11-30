# 更新日志

> **语言**：[English](./CHANGELOG.md) | **简体中文**

## v1.0.0 (2026-11-30)

### 核心亮点
- **全链路中英双语切换（`zh-CN` / `en-US`）**：零依赖 i18n 字典完整覆盖 Modern UI 24 控件、算法校验、软键盘、Retina 签名板、预览壳调试栏与定稿回执、CLI/MCP（`--locale`）、5 套跨行业模板、GitHub Pages 在线展台、中英双语实机截图与全部仓库文档和示例。
- **框架无关表单内核（`@agentprismform/core`）**：响应式 `FormCore`、BFS 联动图、免 `eval` 安全表达式引擎与校验运行时。
- **真正三端齐平（24 控件）**：Vue 3 Modern H5、React 18 Web/WebView 与微信小程序原生 WXML/WXSS，内置 GB 11643-1999 身份证 Mod-11 校验、银行卡 Luhn 校验、PC/移动端自适应软键盘、Retina 签名板、审阅脱敏态、`dateRange`「长期」快捷项与可重复 `list` 子表。
- **与 Agent 共生插件（`@agentprismform/agent-plugin`）**：零依赖 CLI + 19 工具 stdio MCP Server（同时兼容 LSP `Content-Length` 与 NDJSON）、一键接入 Antigravity / DeepSeek-Harness / Claude Code / Cursor、SSE 1 秒热刷新、双轨定稿 `release-export` 与离线单文件 HTML 导出。
- **数据契约与本地数据中心（P1–P3）**：确定性派生 JSON Schema (Draft 2020-12)、TypeScript DTO、中英文字段字典（`snake_case` / `camelCase`）、契约对齐校验、声明式 `OutputMapping`、幂等本地 JSONL 收件箱、分类汇总、UTF-8 BOM 中文脱敏 CSV、HMAC-SHA256 签名 `WebhookSink` 与 `SubmissionSinkAdapter` 扩展接口。
- **5 套去耦合跨行业双语起步模板（`@agentprismform/templates`）**：活动报名、SaaS 商家入驻、NPS 调研、HR 招聘应聘与门诊预约（均提供中英双版）。
