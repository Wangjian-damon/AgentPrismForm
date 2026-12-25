# AgentPrismForm v2.10.0 开源首发工具包

> **语言**：[English](./LAUNCH_KIT.md) | **简体中文**

## 线上实测链接（零后端·打开即玩）
- **GitHub 公开仓库**：https://github.com/Wangjian-damon/AgentPrismForm
- **✨ 交互式智能填表 & 6 皮肤沙盒（中文）**：https://wangjian-damon.github.io/AgentPrismForm/playground/?lang=zh
- **✨ 交互式智能填表 & 6 皮肤沙盒（English）**：https://wangjian-damon.github.io/AgentPrismForm/playground/?lang=en
- **多端纯渲染折射展台（中/英）**：https://wangjian-damon.github.io/AgentPrismForm/playground/render.html?lang=zh
- **Release v2.10.0**：https://github.com/Wangjian-damon/AgentPrismForm/releases/tag/v2.10.0

---

## 1. 中文社区首发帖模板（掘金 / V2EX / Linux.do / 知乎）

**标题建议**：
> 开源了 **AgentPrismForm v2.10.0**：给任意标准 JSON Schema / Zod v4 表单 10 行代码加上语音/口述/拍图认知智填（Wave 0 <1ms 回显 + 主权红线 0 越界 + 100% 无头自绘或 6 套皮肤，MIT）

**正文骨架**：
1. **痛点**：手机上填长表单体验极差；让大模型直接写 JSX 表单经常改坏校验和条件显隐；套壳聊天填表不仅容易幻觉误填，还可能胡乱勾选隐私协议。
2. **解法（确定性无 `eval` 内核 + 认知智填 + 28 工具 Agent MCP）**：
   - **原生兼容标准 JSON Schema / Zod v4**：直接传入 Draft 2020-12 JSON Schema（支持 `$ref`、`oneOf`、嵌套分组、可重复子表与 `if/then` 条件显隐），编译进无 `eval` 的确定性 `FormCore`；
   - **Wave 0 <1ms 即时回显 + Hybrid 秒级整单智填**：支持口述/粘贴/拍名片与本地或云端模型，同句解锁条件联动；192 例公开消融评测中**主权红线（协议勾选与手写签名）保持 0 / 192 违规**、标准 JSON Schema 误填率 2.8%（英）/ 3.5%（中）；
   - **绝不绑死 UI**：提供 6 套作用域皮肤开箱即用，也可直接接入 **100% 无头控制器 `createIntakeController()`**（`./browser` 零 DOM/CSS）驱动 Shadcn / Tailwind / AntD / Element Plus 等自有组件库；另提供可选伴生多端渲染器仓 `AgentPrismForm-Renderers`（Vue 3 / React 18+ Beta，小程序持续打磨中）；
   - **Agent 共生造表 + SEP-1865 实时预览**：28 个零依赖 MCP 工具支持 Antigravity / Claude Code / Claude Desktop / Cursor / VS Code，对话内实时预览与 `FormCore` 无头自测，一键产出纯 Schema 与离线 HTML。
3. **打开即玩（零后端浏览器直跑）**：
   - 交互式智能填表 & 6 皮肤沙盒（可在线改 JSON Schema 实时编译）：https://wangjian-damon.github.io/AgentPrismForm/playground/?lang=zh
   - GitHub 开源仓库（MIT）：https://github.com/Wangjian-damon/AgentPrismForm
   - 推荐首屏配图：`docs/assets/intake-sandbox-zh.png` 与 `docs/assets/intake-mobile-tdesign-zh.png`（英文社区配 `intake-sandbox-en.png` + `intake-mobile-dark-en.png`）。
