import type { Component } from 'vue'
import ModernFormGroup from './ModernFormGroup.vue'
import ModernFormItemBridge from './ModernFormItemBridge.vue'

export interface ModernShellComponents {
  FormGroupComponent: Component
  FormItemComponent: Component
}

/** 传给 form-render-vue `<FormRender v-bind="getModernShellComponents()" />`（零第三方 UI 库依赖） */
export function getModernShellComponents(): ModernShellComponents {
  return {
    FormGroupComponent: ModernFormGroup,
    FormItemComponent: ModernFormItemBridge,
  }
}
