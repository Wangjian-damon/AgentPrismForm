# React 18 Host Adapter Example

> **Language**: **English** | [简体中文](./README.zh-CN.md)

Shows how to render a finalized `FormSchema` in a React 18 Web or App WebView application using `@agentprismform/render-web` with custom business handlers and `customControls`.

```bash
# 1 single package (pulls core, render & render-task automatically; 0 CSS imports needed)
npm install @agentprismform/render-web
```

### 5-Line Quickstart (`<PrismForm>` + `createFetchHostHandlers`)

```tsx
import { PrismForm, createFetchHostHandlers } from '@agentprismform/render-web'
import bundle from './form.bundle.json'

const handlers = createFetchHostHandlers({ smsUrl: '/api/sms/send', uploadUrl: '/api/files/upload' })
export default function App() {
  return <PrismForm bundle={bundle} locale="en-US" hostHandlers={handlers} onSubmit={(data) => console.log(data)} />
}
```

See [`App.tsx`](./App.tsx) for full low-level `<FormRender>` control.
