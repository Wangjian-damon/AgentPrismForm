<script setup lang="ts">
import { provide, computed, type Component } from 'vue'
import type { FormCore } from '@agentprismform/core'
import type { ResolvedFormGroup } from '@agentprismform/render'
import type { LabelPosition } from '@agentprismform/render'
import {
  FORM_UI_HOST_HANDLERS_KEY,
  type FormUiHostHandlers,
} from '@agentprismform/render-ui'
import DefaultFormGroup from './FormGroup.vue'
import DefaultFormItem from './FormItem.vue'

/** 对齐 TDesign Form.labelAlign（不接 TD Form 校验） */
export type FormLabelAlign = 'left' | 'right' | 'top'
export type FormContentAlign = 'left' | 'right'

const props = defineProps<{
  groups: ResolvedFormGroup[]
  fields: Record<string, any>
  formCore: FormCore
  /** 自定义控件注册表：key → Vue 组件 */
  customControls?: Record<string, any>
  /**
   * @deprecated 优先用 labelAlign（对齐 TD Form）。
   * top → 竖直；left → 水平。
   */
  labelPosition?: LabelPosition
  /** 表单顶层标题（可选） */
  title?: string
  /**
   * 表单级标签排布，对齐 TDesign Form `labelAlign`：
   * top=竖直（标签在上）；left/right=水平（标签在左/右）。
   * @see https://tdesign.tencent.com/miniprogram/components/form
   */
  labelAlign?: FormLabelAlign
  /** 水平排布时标签宽度，对齐 TD Form labelWidth（默认 81px） */
  labelWidth?: number | string
  /** 内容对齐，对齐 TD Form contentAlign */
  contentAlign?: FormContentAlign
  /**
   * 可选：替换默认 FormGroup（例如 TDesign TdFormGroup）。
   * 与 FormItemComponent 一起由 @agentprismform/render-ui getTdesignShellComponents() 提供。
   */
  FormGroupComponent?: Component
  /** 可选：替换默认 FormItem（例如 TDesign TdFormItemBridge） */
  FormItemComponent?: Component
  /**
   * TD 壳宿主注入（searchSuggest / loadAddressChildren / uploadFile / sendVerifyCode）。
   * 见 docs/form-ui-host-integration.md
   */
  hostHandlers?: FormUiHostHandlers | null
}>()

const resolvedLabelAlign = computed<FormLabelAlign>(() => {
  if (props.labelAlign === 'left' || props.labelAlign === 'right' || props.labelAlign === 'top') {
    return props.labelAlign
  }
  if (props.labelPosition === 'top') return 'top'
  if (props.labelPosition === 'left') return 'left'
  return 'left'
})

/** 旧壳 FormItem 仍消费 LabelPosition */
const themeLabelPosition = computed<LabelPosition>(() =>
  resolvedLabelAlign.value === 'top' ? 'top' : 'left',
)

provide('customControls', props.customControls || {})
provide('themeLabelPosition', themeLabelPosition)
provide('formUiLayout', computed(() => ({
  labelAlign: resolvedLabelAlign.value,
  labelWidth: props.labelWidth ?? '81px',
  contentAlign: props.contentAlign ?? 'left',
})))
provide(
  'FormItemComponent',
  computed(() => props.FormItemComponent || DefaultFormItem),
)
provide(
  FORM_UI_HOST_HANDLERS_KEY,
  computed(() => props.hostHandlers ?? null),
)

const GroupComp = computed(() => props.FormGroupComponent || DefaultFormGroup)
</script>

<template>
  <div
    class="form-render"
    :data-shell="FormGroupComponent ? 'override' : 'default'"
    :data-label-align="resolvedLabelAlign"
    :data-content-align="contentAlign || 'left'"
  >
    <div v-if="title" class="form-render__title">{{ title }}</div>
    <component
      :is="GroupComp"
      v-for="group in groups"
      :key="group.key"
      :group="group"
      :fields="fields"
      :formCore="formCore"
    />
    <slot name="footer" />
  </div>
</template>

<style scoped>
.form-render {
  max-width: 375px; margin: 0 auto; min-height: 100vh;
  background: linear-gradient(180deg, #E8F4FD 0%, #F5FAFF 100%);
}
.form-render[data-shell='override'] {
  width: 100%;
  max-width: none;
  margin: 0;
  min-height: 100%;
  background: var(--td-bg-color-page, #f3f3f3);
  padding: 12px 0 24px;
}
.form-render__title {
  padding: 16px 16px 4px;
  font-size: 18px;
  font-weight: 600;
  line-height: 26px;
  color: var(--td-text-color-primary, rgba(0, 0, 0, 0.9));
}
</style>
