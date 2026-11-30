<script setup lang="ts">
import { computed } from 'vue'
import type { FormItem } from '@agentprismform/core'

const props = defineProps<{ item: FormItem; field: any; formCore: any }>()
const emit = defineEmits(['change'])

const trueValue = computed(() => props.item.props?.trueValue ?? 'true')
const falseValue = computed(() => props.item.props?.falseValue ?? '')
const checked = computed(() => {
  const v = props.field?.value
  return v === trueValue.value || v === true || v === 1 || v === '1'
})
const labelText = computed(
  () => props.item.label || props.item.props?.guideText || '本人已阅读并同意相关协议',
)

function onToggle() {
  if (props.field?.disabled) return
  const next = checked.value ? falseValue.value : trueValue.value
  emit('change', { value: next, eventType: 'pickChange' })
}
</script>

<template>
  <div class="ctrl-agreement">
    <label class="agreement-row" @click.prevent="onToggle">
      <span class="checkbox" :class="{ checked, disabled: field?.disabled }">
        <span v-if="checked" class="check-mark">✓</span>
      </span>
      <span class="agreement-text">{{ labelText }}</span>
    </label>
  </div>
</template>

<style scoped>
.ctrl-agreement { padding: 4px 0; }
.agreement-row {
  display: flex; align-items: flex-start; gap: 8px; cursor: pointer;
}
.checkbox {
  width: 20px; height: 20px; border: 2px solid #d9d9d9; border-radius: 4px;
  display: flex; align-items: center; justify-content: center; flex-shrink: 0; margin-top: 1px;
}
.checkbox.checked { background: #1890ff; border-color: #1890ff; }
.checkbox.disabled { opacity: 0.5; }
.check-mark { color: #fff; font-size: 14px; }
.agreement-text { font-size: 13px; color: #666; line-height: 1.5; }
</style>
