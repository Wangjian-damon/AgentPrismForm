# AgentPrismForm v2.7.0 开源首发工具包

> **语言**：[English](./LAUNCH_KIT.md) | **简体中文**

## 线上实测链接（零后端·打开即玩）
- **GitHub 公开仓库**：https://github.com/Wangjian-damon/AgentPrismForm
- **✨ 交互式智能填表 & 6 皮肤沙盒（中文）**：https://wangjian-damon.github.io/AgentPrismForm/playground/?lang=zh
- **✨ 交互式智能填表 & 6 皮肤沙盒（English）**：https://wangjian-damon.github.io/AgentPrismForm/playground/?lang=en
- **多端纯渲染折射展台（中/英）**：https://wangjian-damon.github.io/AgentPrismForm/playground/?lang=zh
- **Release v2.7.0**：https://github.com/Wangjian-damon/AgentPrismForm/releases/tag/v2.7.0

---

## 1. 中文社区首发帖模板（掘金 / V2EX / Linux.do / 知乎）

**标题建议**：
> 开源了 **AgentPrismForm v2.7.0**：丢入任意标准 JSON Schema / Zod，手机端说一句话 10ms 填完 10 个字段（内置 6 套皮肤 + 100% 无头自绘 + Vue/React/小程序三端齐平，MIT）

**正文骨架**：
1. **痛点**：手机上填长表单体验极差；让大模型直接写 JSX 表单又经常改坏校验和条件显隐；套壳聊天填表既慢又容易胡乱勾选隐私协议。
2. **解法（确定性内核 + 认知智填 + 28 个 MCP 工具）**：
   - **原生兼容标准 JSON Schema / Zod v4**：直接传入 Draft 2020-12 JSON Schema（支持 `$ref`、`oneOf`、嵌套分组、可重复子表与 `if/then` 条件显隐），1 行代码编成动态表单；
   - **一句话/语音/拍名片极速填表**：1ms 确定性快通道 + 本地/端侧 SLM 与私有热词语音 SPI（伴生仓 `prism-inference`），同句解锁条件联动，协议勾选与手写签名守住**主权红线**绝不自动代勾；
   - **绝不绑死 UI**：内置 6 套作用域皮肤（暖纸言笺、TDesign 蓝、金融深蓝、暗黑极客等），也可直接切 **100% 无头控制器 `createIntakeController()`** 接管任意组件库，或按需接入独立伴生仓 `AgentPrismForm-Renderers`（Vue 3 / React 18 / 微信小程序）；
   - **Agent 共生造表 + SEP-1865 实时预览**：28 个零依赖 MCP 工具寄生于 Antigravity / Claude Code / Cursor / DeepSeek-Harness，对话内实时预览与自测，一键产出纯 Schema 与零调试栏独立 HTML。
3. **打开即玩（零后端浏览器直跑）**：
   - 交互式智能填表 & 6 皮肤沙盒（可在线改 JSON Schema 实时编译）：https://wangjian-damon.github.io/AgentPrismForm/playground/?lang=zh
   - GitHub 开源仓库（MIT）：https://github.com/Wangjian-damon/AgentPrismForm
   - 推荐首屏配图：`docs/assets/intake-sandbox-zh.png` 与 `docs/assets/intake-mobile-tdesign-zh.png`（英文社区配 `intake-sandbox-en.png` + `intake-mobile-dark-en.png`）。
