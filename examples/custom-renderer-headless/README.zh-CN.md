# 自定义渲染器与接入自有组件库（BYO-UI）

> **语言**：[English](./README.md) | **简体中文**

AgentPrismForm **不强绑定**内置 Modern UI，提供两档零侵入自定义接缝，让你无缝融入现有项目的设计系统：

## 档位 A — 保留内置 24 控件，按需局部覆写或新增业务控件（`customControls`）
Vue 3 与 React 18 统一遵循相同匹配优先级：
`item.key` → `item.type` → `item.render` → `item.props.customControl` → 内置控件。

- **Vue 3**：直接给 `<FormRender>` 传 `:custom-controls="{ company_name: MyCompanyInput, deptPicker: MyDeptPicker }"`（或 `provide(MODERN_CUSTOM_CONTROLS_KEY, ...)`），完整示例见 [`CustomControlsVue.vue`](https://github.com/Wangjian-damon/AgentPrismForm-Renderers/blob/main/examples/custom-renderer-headless/CustomControlsVue.vue)。
- **React 18**：给 `<FormRender>` 传 `customControls={{ company_name: MyCompanyInput, deptPicker: MyDeptPicker }}` 或 render-prop `renderControl={(ctx) => ...}`。

接入后依然自动享有单字段失焦校验、BFS 条件显隐联动、进度定位与统一提交聚焦报错。

## 档位 B — 100% 无头自绘 UI（接入 Ant Design / Element Plus / Vant / Shadcn / Tailwind）
只需安装两个零 UI 依赖的预编译无头内核包：

```bash
# 从 npm 官方源直接安装
npm install @agentprismform/core @agentprismform/render

# 或离线/本地仓库开发备选
npm install --install-links ../AgentPrismForm/packages/core ../AgentPrismForm/packages/render
```

参考 [`HeadlessFormRenderer.tsx`](./HeadlessFormRenderer.tsx)（约 65 行代码），即可用任意前端框架与自家组件库驱动同一份 `FormSchema`。
