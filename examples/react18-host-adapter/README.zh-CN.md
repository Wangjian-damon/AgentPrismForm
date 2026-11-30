# React 18 宿主接入示例

> **语言**：[English](./README.md) | **简体中文**

演示如何在 React 18 Web / Next.js / App WebView 应用中通过 `@agentprismform/render-web` 渲染定稿 `FormSchema`，挂载业务自定义回调与 `customControls`。

```bash
# 只需安装 1 个包（自动拉取 core / render / render-task，无需额外引 CSS）
npm install @agentprismform/render-web
```

### 5 行代码开箱上手（`<PrismForm>` + `createFetchHostHandlers`）

```tsx
import { PrismForm, createFetchHostHandlers } from '@agentprismform/render-web'
import bundle from './form.bundle.json'

const handlers = createFetchHostHandlers({ smsUrl: '/api/sms/send', uploadUrl: '/api/files/upload' })
export default function App() {
  return <PrismForm bundle={bundle} locale="zh-CN" hostHandlers={handlers} onSubmit={(data) => console.log(data)} />
}
```

如需直接控制底层 `<FormRender>`，请参考同目录下的 [`App.tsx`](./App.tsx)。
