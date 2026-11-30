# Contributing to AgentPrismForm

> **Language**: **English** | [简体中文](./CONTRIBUTING.zh-CN.md)

Thank you for helping build **AgentPrismForm**!

## Design Principles
1. **Symbiotic with AI Agents (Zero-Canvas)**: Authoring lives inside host AI Agents via deterministic MCP / CLI tools—never rebuild a drag-and-drop studio or web chat box.
2. **True 3-Platform Parity**: Core controls and validators should stay consistent across Vue 3 Modern, React 18 Web, and native WeChat Miniapp.
3. **First-Class Bilingual UX**: Every user-facing control, validator, template, and document should support `en-US` and `zh-CN` cleanly.
4. **Zero Heavy Dependencies**: Keep `@agentprismform/core` and `@agentprismform/agent-plugin` lightweight and dependency-free.
5. **Open-Core Cleanliness**: `SubmissionSinkAdapter` defines the standard integration seam—keep core decoupled from proprietary SaaS SDKs.

## Local Smoke Verification
```bash
node packages/agent-plugin/bin/form-agent.cjs describe
node packages/agent-plugin/bin/form-agent.cjs schema-validate \
  --schema packages/templates/schemas/event-registration.en.schema.json
node packages/agent-plugin/bin/form-agent.cjs schema-contract \
  --schema packages/templates/schemas/event-registration.en.schema.json
```
