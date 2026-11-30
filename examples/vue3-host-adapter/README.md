# Vue 3 Host Adapter Example

> **Language**: **English** | [简体中文](./README.zh-CN.md)

Shows how to consume a finalized `form.bundle.json` (from `release-export` or `scaffold-host`) inside an existing Vue 3 application, provide `MODERN_LOCALE_KEY` (`'en-US' | 'zh-CN'`), override widgets with `customControls`, and wire your real SMS, file upload, map picker, and submission APIs.

```bash
# 1 single package (pulls core, render, render-task & render-ui automatically)
npm install @agentprismform/render-vue
```

### 5-Line Quickstart (`<PrismForm>` + `createFetchHostHandlers`)

```vue
<script setup lang="ts">
import { PrismForm, createFetchHostHandlers } from '@agentprismform/render-vue'
import '@agentprismform/render-vue/style.css'
import bundle from './form.bundle.json'

const handlers = createFetchHostHandlers({ smsUrl: '/api/sms/send', uploadUrl: '/api/files/upload' })
const onSubmit = (data: Record<string, any>) => fetch('/api/submit', { method: 'POST', body: JSON.stringify(data) })
</script>
<template>
  <PrismForm :bundle="bundle" locale="en-US" :host-handlers="handlers" @submit="onSubmit" />
</template>
```

See [`App.vue`](./App.vue) for full low-level `FormCore` + `<FormRender>` control.
