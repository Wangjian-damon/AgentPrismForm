# AgentPrismForm v1.3.0 开源首发工具包

> **语言**：[English](./LAUNCH_KIT.md) | **简体中文**

## 线上实测链接
- **GitHub 公开仓库**：https://github.com/Wangjian-damon/AgentPrismForm
- **在线双语展台（中文）**：https://wangjian-damon.github.io/AgentPrismForm/playground/?lang=zh
- **在线双语展台（English）**：https://wangjian-damon.github.io/AgentPrismForm/playground/?lang=en
- **Release v1.3.0**：https://github.com/Wangjian-damon/AgentPrismForm/releases/tag/v1.3.0

---

## 1. 中文社区首发帖模板（掘金 / V2EX / Linux.do / 知乎）

**标题建议**：
> 开源了一个“寄生在 AI Agent 里”的跨端表单引擎 **AgentPrismForm**：不搞低代码拖拉拽，对话 30 秒生成 Vue/React/小程序三端表单 + 数据契约 + 本地收件箱（MIT · 中英双语）

**正文骨架**：
1. **痛点**：传统低代码表单平台重、配置繁琐；让大模型直接写 JSX 表单又经常改一处坏一片、没校验、跨不了小程序、也不知道前后端字段 Key 怎么对齐。
2. **解法（与 Agent 共生）**：我们没有再造一个网页聊天框或画布，而是做了 **20 个零依赖 MCP 工具 + 无头 `FormCore` 自测门禁**：
   - 你在 Antigravity / DeepSeek-Harness / Claude Code / Cursor 里直接聊需求或丢入 PRD；
   - Agent 先做 1 轮极简澄清（包括后端字段 `key` 规范与语言）；
   - 原子 `schema-patch` 自动补齐身份证 Mod-11 / 银行卡 Luhn / 手机号正则与自适应软键盘；
   - 侧边栏 SSE **1 秒实时热更新**，一键切换中/英文与 Draft/Final，还能双轨导出移动端合一包和零调试栏定稿单文件 HTML（自带 `localStorage` 断点续填）；
   - 自动派生 JSON Schema / TS 接口 / 中英文字段表，支持 `OutputMapping` 嵌套映射、本机收件箱、一键导中文脱敏 Excel CSV 与 HMAC-SHA256 签名 Webhook 回传。
3. **体验与仓库链接**：
   - 在线纯渲染展台（支持中/英文 & 手机/PC & Draft/Final 一键切换）：https://wangjian-damon.github.io/AgentPrismForm/playground/?lang=zh
   - GitHub 开源仓库（MIT）：https://github.com/Wangjian-damon/AgentPrismForm
   - 配图：可直接附 `docs/assets/showcase-prism-zh.png` 与 `docs/assets/preview-live-sse-zh.png`。
