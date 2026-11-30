# Vue 3 Host Adapter Example

> **Language**: **English** | [简体中文](./README.zh-CN.md)

Shows how to consume a finalized `form.bundle.json` (from `release-export` or `scaffold-host`) inside an existing Vue 3 application, provide `MODERN_LOCALE_KEY` (`'en-US' | 'zh-CN'`), override widgets with `customControls`, and wire your real SMS, file upload, map picker, and submission APIs.

```bash
# Option A: Install prebuilt packages directly from a local AgentPrismForm clone (works immediately)
npm install --install-links ../AgentPrismForm/packages/core ../AgentPrismForm/packages/render ../AgentPrismForm/packages/render-task ../AgentPrismForm/packages/render-ui ../AgentPrismForm/packages/render-vue

# Option B: Install from npm (once @agentprismform/* is published)
npm install @agentprismform/core @agentprismform/render @agentprismform/render-task @agentprismform/render-vue @agentprismform/render-ui
```
