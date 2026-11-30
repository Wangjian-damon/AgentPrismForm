# Agent-First Principles

> **Language**: **English** | [简体中文](./AGENT_FIRST_PRINCIPLES.zh-CN.md)

## Core Axiom

> **We no longer build single-role tools for frontend, backend, or ops silos — we box end-to-end deterministic closed-loop capabilities directly for AI Agents.**
>
> As role boundaries blur in the Agent-driven era, everyone extends their reach through an Agent. The direct consumer of our capability is the **Agent**; humans focus on intent, visual confirmation, and real business outcomes.

## Six Iron Laws

1. **Single Entry for the Agent, Complexity Inside the Box**: Ship **1 entry package** (`@agentprismform/agent-plugin`). Platform runtimes and internal engine packages exist inside the Agent's toolbox — never force humans to shop through 9 packages.
2. **Closed Loops, Not Loose Parts**: Every capability must cover `Intent → Structured FormSchema → Static Governance & Headless Self-Test → Visual Live Confirmation → Auto Delivery`. Any manual seam left for humans to glue together is a bug.
3. **Agent Decides, Deterministic Kernel Guarantees**: Let the Agent handle fuzzy intent, reverse-authoring (from PRDs, OpenAPI, SQL, or TypeScript interfaces), and target selection; lock state, validation, BFS relations, multi-platform rendering, and PII guardrails inside a deterministic kernel.
4. **Role-Less Auto Delivery**: Calling `form_scaffold_host` with `platform: "auto"` inspects the workspace and picks Vue 3, React 18, WeChat Miniapp, or zero-dependency `standalone` HTML automatically — no frontend background assumed.
5. **Agent DX Is Product UX**: Small unambiguous tool contracts, copy-pasteable examples, self-healing error hints, and mandatory automated `selftest` gates before declaring done.
6. **Structured Flywheel Ready**: Every delivered form shares a machine-readable `FormSchema` and standard submission envelope (`submitUrl`), enabling seamless future evolution into hosted deployment, data collection, and Agent-driven analytics & synthesis.

## 4-Question Design Gate

Before shipping any new feature or package, verify:
1. Can a user unlock the capability by installing just **1 entry** into their Agent?
2. Can a non-frontend builder (backend / ops / PM) complete `author → verify → deliver` through their Agent alone?
3. Are framework detection, package installation, validation, and regression testing handled inside the deterministic toolchain instead of pushed onto humans?
4. Is the delivered artifact structured and machine-readable so an Agent can read it back for future iteration, collection, and analytics?
