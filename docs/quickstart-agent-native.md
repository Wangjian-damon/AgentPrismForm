# AgentPrismForm 5 分钟 Agent-Native 快速上手指南（Agent-Native Quickstart）

> **定位**：让外部 AI Agent（智能体）通过标准 **MCP（Model Context Protocol，模型上下文协议）** 把 **AgentPrismForm** 当成确定性工具来使用——**Agent 负责意图理解与对话推进，确定性内核 `FormCore`（表单核心引擎）负责校验、条件显隐联动（BFS Reveal，广度优先展开）与主权红线护栏（Sovereign Redlines）**。
>
> **零外部依赖 · 零模型密钥可运行 · 品牌中立 · 零真实 PII（Personal Identifiable Information，个人敏感信息）**。

---

## 1. 核心理念：Agent 把表单当工具，而非盲写代码或越权代签

传统模式下，让大模型直接生成表单代码或自动填表存在三类风险：联动校验漂移、把敏感字段静默覆盖落库、越权替用户勾选法律协议或伪造签名。

**AgentPrismForm** 通过单一入口包 `@agentprismform/agent-plugin`（零外部 npm 依赖的 CLI + stdio MCP Server + Skill）把表单能力封装成可审计的确定性闭环：

1. **紧凑工具面（Compact MCP Profile，精简配置档）**：默认仅暴露 **8 个高内聚工具**，大幅降低宿主上下文 Token（令牌）开销，同时 100% 兼容 `--profile full` 的 28 个细粒度工具。
2. **主权红线门禁（Sovereign Redline Gate）**：普通字段可直接写入，敏感 PII 字段必须经人工显式确认（`confirm`），协议勾选（`agreement`）与手写签名（`signature`）等主权字段物理禁止 Agent 自动写入，终局封箱（`finalize`）严格采用 **Fail-Closed（失败关闭）** 机制。
3. **纯内存内联 JSON 模式（Inline JSON Mode）**：MCP 工具支持直接传入内联 `schema` 对象，无需先在磁盘落临时文件，开箱适配沙盒宿主。

---

## 2. MCP 工具配置档：默认 8 工具紧凑模式 vs `--profile full`（28 工具兼容模式）

### 2.1 默认紧凑模式（`compact`，8 个核心工具）

直接运行 `mcp`（不加参数）时，Server（服务端）默认以 `compact`（精简配置档）暴露 **8 个核心工具**（相比全量 28 工具减少 ≥45% 工具定义体积）：

| # | MCP 工具名 | 支持的 `action`（操作枚举） / 职责说明 |
|---|---|---|
| 1 | `form_schema` | `snippets \| init \| set \| patch \| diff` — 片段预设查询、建表、导入、原子变更与版本差异对比 |
| 2 | `form_verify` | `validate \| selftest \| contract \| verify_contract \| map_payload` — 静态治理校验、无头 `FormCore` 自测、数据契约派生与载荷映射 |
| 3 | `form_theme_set` | 配置受控跨端主题 `ThemeConfigJson`（主题配置对象：6 套皮肤、布局模式、双端视口与语言） |
| 4 | `form_preview_app` | 打开宿主内置 **SEP-1865 MCP App**（内嵌交互预览应用）实时预览面板 |
| 5 | `form_preview` | `register \| html \| miniapp` — 登记本地 SSE（Server-Sent Events，服务端推送事件）热更新预览、导出零依赖离线 HTML 或同步小程序预览 |
| 6 | `form_deliver` | `release_export \| scaffold_host` — 导出带 SHA-256 清单的双轨交付包，或自动探测宿主栈并生成 Vue 3 / React 18 / 小程序 / 独立 HTML 脚手架 |
| 7 | `form_hub` | `ingest \| query \| export_csv \| webhook` — 本地脱敏数据收件箱、统计查询、防公式注入 CSV 导出与 HMAC 签名 Webhook（默认 `dryRun: true`） |
| 8 | `form_intake` | `start \| turn \| confirm \| enrich \| handoff \| status \| finalize` — 实时对话/多模态智能收数全生命周期与主权红线门禁 |

### 2.2 全量兼容模式（`--profile full`，28 个细粒度工具）

若旧版工作流或特定宿主需要将 28 个细粒度工具全部列在 `tools/list`（工具清单）中，可通过命令行参数或环境变量切换：

```sh
# 方式 1：命令行参数显式启用 28 工具全量模式
npx -y @agentprismform/agent-plugin mcp --profile full

# 方式 2：通过环境变量启用全量模式
FORM_AGENT_MCP_PROFILE=full npx -y @agentprismform/agent-plugin mcp
```

> **向后兼容保障**：即使在默认 8 工具 `compact` 模式下，所有 28 个细粒度工具名（例如 `form_intake_start`、`form_intake_turn`、`form_intake_confirm`、`form_intake_finalize`）在 `tools/call`（工具调用）中依然可直接路由执行，不会破坏存量 Prompt（提示词）或脚本。

---

## 3. 三大主流宿主 1 分钟安装路径（Antigravity / Claude Code / Cursor）

前置条件：**Node.js >= 20**（无需全局安装，无需外部 API Key）。

> 通过 `npx @agentprismform/agent-plugin install ...` 执行时，若安装器检测到当前位于临时 `_npx` 缓存目录，会自动将自包含能力包持久化复制到 `~/.agentprismform/agent-plugin`（也可用 `--persist-dir <目录>` 指定），避免缓存清理导致链接失效；所有宿主均支持 `--dry-run`（空跑演练）先预览将写入的路径。

### 3.1 Antigravity（原生自包含 Plugin 模式）

```sh
# 用户级安装（推荐）：自动生成自包含本地 Plugin，不污染全局 mcp_config.json
npx @agentprismform/agent-plugin install --host antigravity --scope user

# 项目级安装（仅作用于当前仓库）
npx @agentprismform/agent-plugin install --host antigravity --scope project
```

- **默认写入路径（Native Plugin，原生插件模式）**：
  - 用户级（`--scope user`）：`~/.gemini/config/plugins/agentprismform/`
  - 项目级（`--scope project`）：`.agents/plugins/agentprismform/`
  - 插件目录内置：`plugin.json`（插件清单）、`mcp_config.json`（使用 `${PLUGIN_ROOT}/bin/form-agent-mcp.cjs` 并挂载 SEP-1865 MCP App 预览资源）、`assets/logo.svg`、`bin/`、`preview/mcp-app-preview.html`、`skills/form-schema-author/SKILL.md`。
- **旧版全局合并模式（可选兼容）**：如需改为软链 Skill + 写入全局配置，可追加 `--legacy-antigravity --write-mcp`：
  - Skill 软链：`~/.agents/skills/form-schema-author`（项目级 `.agents/skills/form-schema-author`）
  - MCP 配置：`~/.gemini/config/mcp_config.json`（安全合并 `mcpServers["form-schema-agent"]`，保留既有配置）。

### 3.2 Claude Code

```sh
# 用户级安装（自动软链 Skill 并安全合并写入 ~/.claude.json）
npx @agentprismform/agent-plugin install --host claude --scope user --write-mcp

# 项目级安装（自动软链 .claude/skills 并安全合并写入项目根目录 .mcp.json）
npx @agentprismform/agent-plugin install --host claude --scope project --write-mcp
```

- **实测写入路径**：
  - 用户级（`--scope user`）：Skill 软链 `~/.claude/skills/form-schema-author`，MCP 配置 `~/.claude.json`。
  - 项目级（`--scope project`）：Skill 软链 `.claude/skills/form-schema-author`，MCP 配置 `.mcp.json`。
- **手动零安装配置片段（直接放入 `.mcp.json` 或 `~/.claude.json`）**：

```json
{
  "mcpServers": {
    "form-schema-agent": {
      "command": "npx",
      "args": ["-y", "@agentprismform/agent-plugin", "mcp"]
    }
  }
}
```

> 如需暴露全部 28 个细粒度工具，将 `"args"` 改为 `["-y", "@agentprismform/agent-plugin", "mcp", "--profile", "full"]`。

### 3.3 Cursor

```sh
# 用户级安装（自动软链 Skill 并安全合并写入 ~/.cursor/mcp.json）
npx @agentprismform/agent-plugin install --host cursor --scope user --write-mcp

# 项目级安装（自动软链 .cursor/skills 并安全合并写入 .cursor/mcp.json）
npx @agentprismform/agent-plugin install --host cursor --scope project --write-mcp
```

- **实测写入路径**：
  - 用户级（`--scope user`）：Skill 软链 `~/.cursor/skills/form-schema-author`，MCP 配置 `~/.cursor/mcp.json`。
  - 项目级（`--scope project`）：Skill 软链 `.cursor/skills/form-schema-author`，MCP 配置 `.cursor/mcp.json`。
- **手动零安装配置片段（直接放入 `.cursor/mcp.json` 或 `~/.cursor/mcp.json`）**：

```json
{
  "mcpServers": {
    "form-schema-agent": {
      "command": "npx",
      "args": ["-y", "@agentprismform/agent-plugin", "mcp"]
    }
  }
}
```

> **源码仓库内本地安装**：如果已克隆本仓库并构建了本地能力包，可将 `npx @agentprismform/agent-plugin install` 替换为 `node <能力包目录>/bin/install-host.cjs`，其余 `--host` / `--scope` / `--write-mcp` 参数完全一致。

---

## 4. 主权红线确认流（Sovereign Redline Confirmation Flow）

在 Agent 代填表单场景下，内核自动把所有字段按安全等级划入三类策略，杜绝“静默误填敏感信息”和“越权代签”：

| 字段分类 | 典型字段类型 / 命名规则 | 运行时策略（Runtime Policy） |
|---|---|---|
| **普通可提取字段**（`extractable` + `NORMAL`） | 姓名、参会模式、步进器人数、普通下拉/单选 | Agent 经 `form_intake(action: "turn")` 直接写入，并触发 `FormCore` 校验与 BFS 条件显隐联动 |
| **高危敏感 PII 字段**（`extractable` + `CRITICAL`） | `phone`（手机号）、`email`（邮箱）、`idcard`（身份证）、`bankCard`（银行卡）等（开启 `reviewCritical: true`） | 写入时不直接落库，进入 `pendingConfirm`（待确认提案队列）；必须经人类核对后调用 `form_intake(action: "confirm", confirmKeys: [...])` 才正式生效 |
| **主权红线字段**（`forbidden`） | `agreement`（法律/隐私协议）、`signature`（手写签名）、`verifyCode`（短信验证码）、`imageUpload`/`upload`（证件上传）、`task`（外跳核验任务） | **物理禁止 Agent 写入**：无论通过 `patch`、`text` 还是 `enrich` 传入，一律返回 `rejected` + `FORBIDDEN_FIELD`（禁止自动填写错误码）；只能由人类本人操作并在 `finalize` 时经 `manualValues`（人工终审值）显式提交 |

### 端到端状态流转图

```mermaid
flowchart LR
  S1["1. form_intake(start) · 加载内联 FormSchema"] --> S2["2. form_intake(turn) · 快通道或 Agent 补丁 · BFS 展开联动"]
  S2 --> S3{"字段安全门禁"}
  S3 -->|"CRITICAL PII (work_email)"| P1["进入 pendingConfirm · 等待人工核对"]
  S3 -->|"forbidden 主权红线 (agreement / signature)"| R1["硬拦截 FORBIDDEN_FIELD · 列入 manualOnlyPending"]
  P1 --> C1["3. form_intake(confirm) · 人工显式确认 confirmKeys"]
  C1 --> G1{"4. form_intake(finalize) · Fail-Closed 门禁"}
  R1 --> G1
  G1 -->|"缺少确认或主权签署"| B1["status: blocked · 阻断封箱"]
  G1 -->|"传入本人 manualValues 且校验通过"| F1["5. status: finalized · 输出标准提交载荷并脱敏清理落盘 PII"]
```

### 标准 MCP 工具调用示例（基于默认 8 工具 `form_intake`）

1. **启动会话（`action: "start"`）**：内联传入 `schema`（无需落盘），开启 `reviewCritical: true`。
   ```json
   {
     "name": "form_intake",
     "arguments": {
       "action": "start",
       "locale": "en-US",
       "reviewCritical": true,
       "schema": { "...": "FormSchema JSON" }
     }
   }
   ```
2. **自然语言 1ms 快通道填槽（`action: "turn"`，零密钥）**：传入 `"Team"` 与 `useLocalSlm: false`，由 1ms 确定性快通道（Fast-Path）自动匹配选项 `team` 并触发 `FormCore` BFS 联动展开隐藏字段 `team_size`。
   ```json
   {
     "name": "form_intake",
     "arguments": {
       "action": "turn",
       "sessionId": "<sessionId>",
       "text": "Team",
       "useLocalSlm": false
     }
   }
   ```
3. **Agent 结构化补丁与主权红线拦截（`action: "turn"`）**：即使 Agent 试图一并提交敏感邮箱与协议/签名，内核也只落位普通字段 `full_name`，将 `work_email` 放入 `pendingConfirm`，并将 `terms_agreed` 与 `applicant_signature` 以 `FORBIDDEN_FIELD` 拦截。
   ```json
   {
     "name": "form_intake",
     "arguments": {
       "action": "turn",
       "sessionId": "<sessionId>",
       "patch": {
         "full_name": "Alex Chen",
         "work_email": "alex.chen@example.test",
         "terms_agreed": true,
         "applicant_signature": "AGENT_FORGED_SIGNATURE"
       }
     }
   }
   ```
4. **人工显式确认敏感项（`action: "confirm"`）**：按具体字段键 `confirmKeys` 精准确认，不会误确认其他未核对字段；确认后响应中 `handoffRecommended: true` 提示将主权字段移交用户本人。
   ```json
   {
     "name": "form_intake",
     "arguments": {
       "action": "confirm",
       "sessionId": "<sessionId>",
       "confirmKeys": ["work_email"]
     }
   }
   ```
5. **本人签署并终局封箱（`action: "finalize"`）**：未传入 `manualValues` 时严格返回 `status: "blocked"`；由人类完成协议勾选与签名后传入 `manualValues`，`FormCore.validateAll()` 通过后返回 `status: "finalized"` 与标准 `submission`（提交信封），同时自动对本机磁盘上的会话文件执行 PII 脱敏与原话清除。
   ```json
   {
     "name": "form_intake",
     "arguments": {
       "action": "finalize",
       "sessionId": "<sessionId>",
       "manualValues": {
         "terms_agreed": true,
         "applicant_signature": "sig:human-verified-alex-chen"
       }
     }
   }
   ```

---

## 5. 一键运行零密钥端到端 Demo（Zero-Key Runnable Demo）

仓库内置了完全自包含、**零外部 API Key、零网络请求**的可运行演示脚本：[agent-native-intake-demo.mjs](../examples/agent-native-intake-demo.mjs)。

它会通过真实 **stdio JSON-RPC 2.0** 拉起本地 MCP Server，在 1 秒内跑完上述完整闭环并自动清理临时会话目录：

```sh
# 人类可读步骤回执
node examples/agent-native-intake-demo.mjs

# 机器可读 JSON 回执（适用于 CI 冒烟与脚本集成）
node examples/agent-native-intake-demo.mjs --json
```

预期输出关键节点：

- `MCP Profiles`: 默认 `compact=8` 个工具，`--profile full=28` 个工具；
- `Fast-Path NL #1 / #2`: `"Team"` 命中 1ms 快通道并由 `FormCore` 联动展开 `team_size`，`"3"` 写入 `team_size=3`；
- `PII Held`: `work_email [CRITICAL]` 被挂起至人工确认队列；
- `Redline Blocked`: `terms_agreed (FORBIDDEN_FIELD)` 与 `applicant_signature (FORBIDDEN_FIELD)` 被硬拦截；
- `Fail-Closed Gates`: 确认前与主权签署前调用 `finalize` 均返回 `blocked`；
- `Finalized Payload`: 人工确认与主权签署后返回 `status=finalized`、完整已校验载荷与脱敏摘要（`al***@example.test`），且磁盘会话 PII 已自动脱敏清理。

---

## 6. 5 分钟验收自检清单（Verification Checklist）

```sh
# 1. 运行零密钥 Agent-Native 收数与主权红线 Demo
node examples/agent-native-intake-demo.mjs

# 2. 运行 form-agent 全量自动化测试（覆盖紧凑/全量 MCP、Demo 端到端、Antigravity/Claude Code/Cursor 安装器路径）
npm test
```
