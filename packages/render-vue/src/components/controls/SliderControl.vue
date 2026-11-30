<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { FormItem } from '@agentprismform/core'

const props = defineProps<{ item: FormItem; field: any; formCore: any }>()
const emit = defineEmits(['change'])

const min = computed(() => Number(props.item.props?.min ?? 0))
const max = computed(() => Number(props.item.props?.max ?? 100))
const step = computed(() => Number(props.item.props?.step ?? 1))

const localValue = ref(toNumber(props.field?.value, min.value))

watch(
  () => props.field?.value,
  (v) => {
    localValue.value = toNumber(v, min.value)
  },
)

function toNumber(v: unknown, fallback: number): number {
  const n = Number(v)
  return Number.isFinite(n) ? n : fallback
}

function onInput(e: Event) {
  localValue.value = Number((e.target as HTMLInputElement).value)
}

function onChange(e: Event) {
  const val = Number((e.target as HTMLInputElement).value)
  localValue.value = val
  emit('change', { value: val, eventType: 'pickChange' })
}
</script>

<template>
  <div class="ctrl-slider">
    <input
      class="ctrl-slider-input"
      type="range"
      :min="min"
      :max="max"
      :step="step"
      :value="localValue"
      :disabled="field?.disabled"
      :aria-label="item.label || '滑块'"
      @input="onInput"
      @change="onChange"
    />
    <span class="ctrl-slider-value">{{ localValue }}</span>
  </div>
</template>

<style scoped>
.ctrl-slider { display: flex; align-items: center; gap: 10px; width: 100%; }
.ctrl-slider-input { flex: 1; min-width: 0; }
.ctrl-slider-value {
  flex-shrink: 0; min-width: 28px; text-align: right; font-size: 13px; color: #333;
}
</style>
