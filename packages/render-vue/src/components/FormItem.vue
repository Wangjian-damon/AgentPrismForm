<script setup lang="ts">
import { computed, inject, unref, type ComputedRef } from 'vue'
import type { FormCore } from '@agentprismform/core'
import type { ResolvedFormItem } from '@agentprismform/render'
import { resolveLabelPosition, type LabelPosition } from '@agentprismform/render'
import InputControl from './controls/InputControl.vue'
import SelectControl from './controls/SelectControl.vue'
import CascaderControl from './controls/CascaderControl.vue'
import SearchControl from './controls/SearchControl.vue'
import AddressControl from './controls/AddressControl.vue'
import AgreementControl from './controls/AgreementControl.vue'
import TaskControl from './controls/TaskControl.vue'
import ListControl from './controls/ListControl.vue'
import DateControl from './controls/DateControl.vue'
import VerifyCodeControl from './controls/VerifyCodeControl.vue'
import ImageUploadControl from './controls/ImageUploadControl.vue'
import SliderControl from './controls/SliderControl.vue'
import {
  computeEffectiveProps,
  resolveControlComponentName,
  normalizeControlPayload,
} from '../helpers'

const props = defineProps<{
  item: ResolvedFormItem
  field: any
  formCore: FormCore
}>()

/** 自定义控件注册表（由 FormRender 注入） */
const customControls = inject<Record<string, any>>('customControls', {})
/** Theme-level label position (optional inject from FormRender；可为 ComputedRef) */
const themeLabelPosition = inject<
  LabelPosition | ComputedRef<LabelPosition> | undefined
>('themeLabelPosition', undefined)

/** 组件名 → Vue 组件引用的运行时注册表 */
const COMPONENT_REGISTRY: Record<string, any> = {
  InputControl,
  SelectControl,
  CascaderControl,
  SearchControl,
  AddressControl,
  AgreementControl,
  TaskControl,
  ListControl,
  DateControl,
  VerifyCodeControl,
  ImageUploadControl,
  SliderControl,
}

const effectiveItem = computed(() => {
  const effectiveProps = computeEffectiveProps(
    props.item.key,
    props.item.type,
    props.item.raw.props || {},
  )
  if (effectiveProps === props.item.raw.props) return props.item
  return {
    ...props.item,
    raw: {
      ...props.item.raw,
      props: effectiveProps,
    },
  }
})

const labelPosition = computed(() =>
  resolveLabelPosition(
    (props.item.raw as any)?.labelPosition,
    unref(themeLabelPosition),
  ),
)

const typeComponent = computed(() => {
  // custom 类型 + 已注册自定义控件
  if (props.item.type === 'custom') {
    const renderName = props.item.raw?.customRender
    if (renderName && customControls[renderName]) {
      return customControls[renderName]
    }
    // 回退：尝试直接传入组件引用
    if (renderName && typeof renderName !== 'string') {
      return renderName
    }
  }
  const name = resolveControlComponentName(props.item.key, props.item.type)
  return COMPONENT_REGISTRY[name]
})

function onControlChange(payload: any) {
  const { value, eventType, extraFields } = normalizeControlPayload(payload)
  props.formCore.setControlData(props.item.key, value, {
    eventType,
    ...(extraFields ? { extraFields } : {}),
  })
}
</script>

<template>
  <div
    class="form-item"
    :class="{
      'form-item-error': field?.errMsg,
      'form-item--top': labelPosition === 'top',
      'form-item--left': labelPosition === 'left',
    }"
    :data-label-position="labelPosition"
    :data-field-key="item.key"
  >
    <label v-if="!item.hideLabel" class="form-label" :class="{ required: item.required }">
      {{ item.label }}
    </label>

    <div class="form-control" :class="{ 'form-control-full': item.hideLabel }">
      <component
        :is="typeComponent"
        :item="effectiveItem.raw"
        :field="field"
        :formCore="formCore"
        @change="onControlChange"
      />
      <div v-if="field?.errMsg" class="form-error">{{ field.errMsg }}</div>
    </div>

    <span v-if="item.rightIcon && !item.hideLabel && labelPosition === 'left'" class="form-icon">
      <span v-if="item.rightIcon === 'arrow'">›</span>
      <span v-else-if="item.rightIcon === 'location'">📍</span>
      <span v-else-if="item.rightIcon === 'search'">🔍</span>
    </span>
  </div>
</template>

<style scoped>
.form-item {
  display: flex; align-items: flex-start; gap: 8px;
  padding: var(--fs-spacing-item-padding-y, 8px) var(--fs-spacing-item-padding-x, 20px);
  min-height: var(--fs-spacing-item-min-height, 38px);
  border-bottom: 1px solid var(--fs-color-divider, #EEEEEE);
}
.form-item:last-child { border-bottom: none; }

.form-item--top {
  flex-direction: column;
  align-items: stretch;
  gap: 4px;
}

.form-label {
  width: var(--fs-label-width, 88px); flex-shrink: 0;
  font-size: var(--fs-label-font-size, 13px); color: var(--fs-label-color, #333);
  line-height: 20px; text-align: left;
}
.form-item--top .form-label {
  width: 100%;
  line-height: 1.4;
}
.form-label.required::before { content: '* '; color: var(--fs-label-required-color, #e74c3c); }

.form-control { flex: 1; min-width: 0; }
.form-item--top .form-control { width: 100%; }
.form-control-full { margin-left: 0; }

.form-icon {
  flex-shrink: 0; width: 16px; text-align: center;
  font-size: 13px; color: var(--fs-color-icon, #bbb); line-height: 20px;
}

.form-error { font-size: 12px; color: var(--fs-color-error, #e74c3c); margin-top: 4px; }
</style>
