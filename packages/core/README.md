# @agentprismform/core

> **Language**: **English** | [简体中文](./README.zh-CN.md)

Zero-dependency, framework-agnostic deterministic form runtime (`FormCore`) with native Standard JSON Schema / Zod v4 compilation (`fromJsonSchema`), eval-free `safe-v1` AST expressions, reactive relations, and structured validation.

## Install

```bash
npm install @agentprismform/core
```

## Quick Start

```ts
import { FormCore, fromJsonSchema } from '@agentprismform/core'

const schema = fromJsonSchema({
  type: 'object',
  required: ['email'],
  properties: {
    email: { type: 'string', format: 'email', title: 'Work Email' },
    needInvoice: { type: 'boolean', title: 'Need Invoice', default: false },
    invoiceTitle: { type: 'string', title: 'Invoice Entity' },
  },
  if: { properties: { needInvoice: { const: true } } },
  then: { required: ['invoiceTitle'] },
})

const core = new FormCore(schema, undefined, { trust: 'untrusted', dialect: 'safe-v1' })
await core.init()
core.setControlData('email', 'alice@acme.dev')
core.setControlData('needInvoice', true)
console.log(core.fields.invoiceTitle.visible) // true
```

## Links
- [AgentPrismForm Monorepo & Docs](https://github.com/Wangjian-damon/AgentPrismForm)
- [Live Sandbox](https://wangjian-damon.github.io/AgentPrismForm/playground/?lang=en)
