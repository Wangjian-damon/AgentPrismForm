<script setup lang="ts">
import { ref, watch, computed } from 'vue'
import type { FormItem } from '@agentprismform/core'

const props = defineProps<{ item: FormItem; field: any; formCore: any }>()
const emit = defineEmits(['change'])

// 本地显示状态（对标原 custom-input 的 local display）
const localValue = ref(props.field?.value || '')

// 外部值变化时同步
watch(() => props.field?.value, (v) => {
  localValue.value = v || ''
})

const isTextarea = computed(() => props.item.type === 'textarea')

function onInput(e: Event) {
  const target = e.target as HTMLInputElement
  localValue.value = target.value
  // inputChange → 仅埋点，不调 setControlData（对标 parser IGNORED）
}

function onBlur(e: Event) {
  const target = e.target as HTMLInputElement
  const val = target.value?.trim() || ''
  localValue.value = val
  // inputBlur → 触发完整 pipeline（value + verify + store + relations）
  emit('change', { value: val, eventType: 'inputBlur' })
}
</script>

<template>
  <div class="ctrl-input-wrapper">
    <textarea
      v-if="isTextarea"
      class="ctrl-input ctrl-textarea"
      :value="localValue"
      :placeholder="item.placeholder || '请输入'"
      :disabled="field?.disabled"
      :maxlength="item.props?.maxlength"
      rows="3"
      @input="onInput"
      @blur="onBlur"
    />
    <input
      v-else
      class="ctrl-input"
      :type="item.type === 'number' ? 'number' : item.type === 'phone' ? 'tel' : 'text'"
      :value="localValue"
      :placeholder="item.placeholder || '请输入'"
      :disabled="field?.disabled"
      :maxlength="item.props?.maxlength"
      @input="onInput"
      @blur="onBlur"
    />
    <span
      v-if="item.props?.guideText"
      class="ctrl-guide"
      @click="emit('change', { eventType: 'guideClick' })"
    >查看示例</span>
  </div>
</template>

<style scoped>
.ctrl-input-wrapper {
  display: flex; align-items: flex-start; gap: 6px;
}
.ctrl-input {
  flex: 1; min-width: 0; padding: 0; font-size: 13px; border: none; outline: none;
  background: transparent; color: #333; line-height: 20px;
  word-break: break-all; white-space: normal; overflow-wrap: break-word;
}
.ctrl-input::placeholder { color: #bfbfbf; }
.ctrl-input:disabled { color: #999; }
.ctrl-textarea { resize: vertical; min-height: 60px; padding: 4px 0; }
.ctrl-guide {
  flex-shrink: 0; font-size: 13px; color: #1989fa; line-height: 20px; cursor: pointer;
}
</style>
