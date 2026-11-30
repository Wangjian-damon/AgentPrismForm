# Vue 3 宿主接入示例

> **语言**：[English](./README.md) | **简体中文**

演示如何在现有 Vue 3 / H5 / App WebView 项目中消费 `release-export` 或 `scaffold-host` 产出的 `form.bundle.json`，注入 `MODERN_LOCALE_KEY`（`zh-CN`/`en-US`）与 `customControls`，并接管真实短信、文件上传、地图选点与提交接口。

```bash
# 只需安装 1 个包（自动拉取 core / render / render-task / render-ui）
npm install @agentprismform/render-vue
```

### 5 行代码开箱上手（`<PrismForm>` + `createFetchHostHandlers`）

```vue
<script setup lang="ts">
import { PrismForm, createFetchHostHandlers } from '@agentprismform/render-vue'
import '@agentprismform/render-vue/style.css'
import bundle from './form.bundle.json'

const handlers = createFetchHostHandlers({ smsUrl: '/api/sms/send', uploadUrl: '/api/files/upload' })
const onSubmit = (data: Record<string, any>) => fetch('/api/submit', { method: 'POST', body: JSON.stringify(data) })
</script>
<template>
  <PrismForm :bundle="bundle" locale="zh-CN" :host-handlers="handlers" @submit="onSubmit" />
</template>
```

如需精细接管底层 `FormCore` 与 `<FormRender>`，请参考同目录下的 [`App.vue`](./App.vue)。
