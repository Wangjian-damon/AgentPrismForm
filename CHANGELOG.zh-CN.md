# 更新日志

> **语言**：[English](./CHANGELOG.md) | **简体中文**

## v1.3.0 (2026-11-30)

### 开发者接入体验（DX）全面抛光
- **单包 5 行代码开箱门面组件 `<PrismForm>`（Vue 3 & React 18）**：
  - 每端只需安装 **1 个包**（`npm install @agentprismform/render-vue` 或 `npm install @agentprismform/render-web`），内部内核依赖自动拉取；
  - `<PrismForm>` 内置托管 `FormCore` 生命周期、单字段失焦校验、BFS 联动、顶部进度条、分步向导、校验失败自动滚屏聚焦，并暴露 `validate() / getValues() / setValue() / reset() / getCore()` 方法；
  - Vue 3 只需 **1 行样式引入**（`import '@agentprismform/render-vue/style.css'`，自动级联加载 `render-ui/style.css`）。
- **React 18 全控件中英双语（`zh-CN` / `en-US`）与 Vue 3 齐平**：新增 `FormWebLocaleContext` / `useWebLocale` / `useWebMessages`，完整覆盖全部 24 控件、弹出选择器、进度条、分步按钮、审阅脱敏态与算法校验提示（Mod-11 / Luhn / 手机号 / 区间 / 附件校验）。
- **零依赖 `createFetchHostHandlers` 标准适配工厂**：由 `render` / `render-vue` / `render-web` 统一导出，3 行配置即可接管 `smsUrl` / `uploadUrl` / `searchUrl` / `addressUrl` / `selectOptionsUrl` 与动态鉴权头。
- **全无头内核包补齐 ESM + CJS 双格式**：`@agentprismform/core`、`@agentprismform/render-task`、`@agentprismform/render` 全面输出 `dist/index.mjs` + `dist/index.js` + 条件 `exports`。
- **一条命令 `npx @agentprismform/agent-plugin install`**：免全局安装即可一键配置宿主 Skill 与 MCP；检测到临时 `_npx` 缓存路径时自动持久化拷贝至 `~/.agentprismform/agent-plugin`，避免缓存清理导致链接失效。

## v1.2.0 (2026-11-30)

### 新增与修复（宿主工程最后一公里闭环）
- **全渲染包预编译 `dist/` 产物**：`@agentprismform/render-ui`、`@agentprismform/render-vue`、`@agentprismform/render-web` 全部内置预编译 ESM（`dist/index.mjs`）、CJS（`dist/index.cjs`）、`.d.ts` 类型声明、独立样式（`./style.css`）、标准 `exports` 与 npm 元数据（`repository`、`homepage`、`bugs`）。
- **第 20 个 MCP 工具 — `form_scaffold_host` / `scaffold-host` CLI**：在 AI Agent 里改完表单后，一键将可挂载的 Vue 3 / React 18 / 微信小程序 / Headless 页面组件 + `form.bundle.json` + `types.d.ts` + `INTEGRATION.md` 脚手架落入目标业务工程。
- **零断链相对引用门禁**：补齐 `render-ui` 缺失的 `resolve-control.ts` 与品牌中立 `sampleData.ts`，剥离内部旧壳契约文件，并将 `auditRelativeImports` 纳入 `auditOssRelease` 自动门禁。
- **npm 自动发包流水线与零 404 安装指引**：新增 `.github/workflows/publish-npm.yml`（支持 npm `--provenance` 溯源签名），并在全部文档补充无需等待 npm 发包、克隆仓库即可本地直接安装的命令。

## v1.1.0 (2026-11-30)

### 新增能力
- **全链路中英双语切换（`zh-CN` / `en-US`）**：零依赖 i18n 字典（`MODERN_LOCALE_KEY`）完整覆盖 Modern UI 24 控件、算法校验、软键盘、Retina 签名板、预览壳、CLI/MCP `--locale`、5 套双语跨行业模板、在线双语展台（含根路径自动跳转）、中英双语实机截图与全套对称双语文档。
- **自定义渲染器与自有组件库接入接缝（BYO-UI）**：
  - **Vue 3（`@agentprismform/render-ui`）**：在 `ModernFormItem` 中打通 `customControls` 局部覆写与新控件注册（支持 `<FormRender :custom-controls>` 与 `MODERN_CUSTOM_CONTROLS_KEY`，按 `item.key → item.type → item.render → item.props.customControl` 匹配），无损保留单字段失焦校验与 BFS 联动。
  - **React 18（`@agentprismform/render-web`）**：在 `<FormRender>` 新增 `customControls` 映射表与 `renderControl` 钩子，补齐 `data-has-error="1"` / `data-custom-control="1"` 定位标记。
  - **无头自绘样板**：新增 [`examples/custom-renderer-headless/`](./examples/custom-renderer-headless/README.zh-CN.md)，演示约 65 行代码基于 `@agentprismform/core` + `@agentprismform/render` 对接任意 UI 库。

## v1.0.0 (2026-11-30)

### 核心亮点
- **框架无关表单内核（`@agentprismform/core`）**：响应式 `FormCore`、BFS 联动图、免 `eval` 安全表达式引擎与校验运行时。
- **真正三端齐平（24 控件）**：Vue 3 Modern H5、React 18 Web/WebView 与微信小程序原生 WXML/WXSS，内置 GB 11643-1999 身份证 Mod-11 校验、银行卡 Luhn 校验、PC/移动端自适应软键盘、Retina 签名板、审阅脱敏态、`dateRange`「长期」快捷项与可重复 `list` 子表。
- **与 Agent 共生插件（`@agentprismform/agent-plugin`）**：零依赖 CLI + 19 工具 stdio MCP Server（同时兼容 LSP `Content-Length` 与 NDJSON）、一键接入 Antigravity / DeepSeek-Harness / Claude Code / Cursor、SSE 1 秒热刷新、双轨定稿 `release-export` 与离线单文件 HTML 导出。
- **数据契约与本地数据中心（P1–P3）**：确定性派生 JSON Schema (Draft 2020-12)、TypeScript DTO、中英文字段字典（`snake_case` / `camelCase`）、契约对齐校验、声明式 `OutputMapping`、幂等本地 JSONL 收件箱、分类汇总、UTF-8 BOM 中文脱敏 CSV、HMAC-SHA256 签名 `WebhookSink` 与 `SubmissionSinkAdapter` 扩展接口。
- **5 套去耦合跨行业起步模板（`@agentprismform/templates`）**：活动报名、SaaS 商家入驻、NPS 调研、HR 招聘应聘与门诊预约。
