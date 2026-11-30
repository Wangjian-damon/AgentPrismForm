# 参与贡献 AgentPrismForm

> **语言**：[English](./CONTRIBUTING.md) | **简体中文**

感谢你参与共建 **AgentPrismForm**！

## 核心设计原则
1. **与 AI Agent 共生（零画布）**：创作与追改保留在宿主 AI Agent 的确定性 MCP / CLI 工具内，不重造网页拖拉拽画布或套壳聊天框。
2. **真正三端齐平**：核心控件与算法校验在 Vue 3 Modern、React 18 Web 与原生微信小程序保持一致。
3. **原生中英双语体验**：所有面向用户的控件文案、算法校验提示、行业模板与仓库文档均需完整支持 `zh-CN` 与 `en-US` 切换。
4. **零重型依赖**：保持 `@agentprismform/core` 与 `@agentprismform/agent-plugin` 轻量化与零外部运行依赖。
5. **Open-Core 边界清晰**：企业私有集成统一经由 `SubmissionSinkAdapter` 扩展，不污染开源内核。

## 本地冒烟自检
```bash
node packages/agent-plugin/bin/form-agent.cjs describe
node packages/agent-plugin/bin/form-agent.cjs schema-validate \
  --schema packages/templates/schemas/event-registration.schema.json
node packages/agent-plugin/bin/form-agent.cjs schema-contract \
  --schema packages/templates/schemas/event-registration.schema.json
```
