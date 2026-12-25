# Custom Renderer & Bring Your Own UI (BYO-UI)

> **Language**: **English** | [简体中文](./README.zh-CN.md)

You are **never locked into** our built-in Modern UI kit. AgentPrismForm gives you two clean customization seams:

## Option A — Keep Built-in Modern UI, Override / Add Individual Controls (`customControls`)
Resolution priority (identical in Vue 3 & React 18):
`item.key` → `item.type` → `item.render` → `item.props.customControl` → built-in control.

- **Vue 3**: Pass `:custom-controls="{ company_name: MyCompanyInput, deptPicker: MyDeptPicker }"` to `<FormRender>` (or `provide(MODERN_CUSTOM_CONTROLS_KEY, ...)`). See [`CustomControlsVue.vue`](https://github.com/Wangjian-damon/AgentPrismForm-Renderers/blob/main/examples/custom-renderer-headless/CustomControlsVue.vue).
- **React 18**: Pass `customControls={{ company_name: MyCompanyInput, deptPicker: MyDeptPicker }}` or `renderControl={(ctx) => ...}` to `<FormRender>`.

Your custom widget automatically inherits single-field blur validation, BFS conditional relations, Review Mode, progress tracking, and submit error auto-scroll.

## Option B — 100% Headless Custom Renderer (Ant Design / Element Plus / Shadcn / Tailwind / Vant)
Install only the two zero-dependency prebuilt headless packages:

```bash
# Install from npm
npm install @agentprismform/core @agentprismform/render

# Or offline/local monorepo fallback
npm install --install-links ../AgentPrismForm/packages/core ../AgentPrismForm/packages/render
```

See [`HeadlessFormRenderer.tsx`](./HeadlessFormRenderer.tsx) (~65 lines) for a complete, production-ready template wiring `FormCore` + `createFormRenderState` to your own design system.
