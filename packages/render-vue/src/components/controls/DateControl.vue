<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { FormItem } from '@agentprismform/core'

const props = defineProps<{ item: FormItem; field: any; formCore: any }>()
const emit = defineEmits(['change'])

const isRange = computed(() => props.item.type === 'dateRange')

const singleValue = ref(normalizeSingle(props.field?.value))
const rangeStart = ref(normalizeRange(props.field?.value)[0])
const rangeEnd = ref(normalizeRange(props.field?.value)[1])

watch(
  () => props.field?.value,
  (v) => {
    if (isRange.value) {
      const [start, end] = normalizeRange(v)
      rangeStart.value = start
      rangeEnd.value = end
    } else {
      singleValue.value = normalizeSingle(v)
    }
  },
)

function normalizeSingle(v: unknown): string {
  if (v == null || v === '') return ''
  return String(v)
}

function normalizeRange(v: unknown): [string, string] {
  if (Array.isArray(v)) return [String(v[0] || ''), String(v[1] || '')]
  if (v && typeof v === 'object') {
    const obj = v as { start?: string; end?: string }
    return [String(obj.start || ''), String(obj.end || '')]
  }
  return ['', '']
}

function commitSingle(e: Event) {
  const val = (e.target as HTMLInputElement).value || ''
  singleValue.value = val
  emit('change', { value: val, eventType: 'pickChange' })
}

function commitRange() {
  const start = rangeStart.value
  const end = rangeEnd.value
  const value = start || end ? [start, end] : ''
  emit('change', { value, eventType: 'pickChange' })
}
</script>

<template>
  <div class="ctrl-date">
    <template v-if="isRange">
      <input
        class="ctrl-date-input"
        type="date"
        :value="rangeStart"
        :disabled="field?.disabled"
        :aria-label="(item.label || '日期') + '开始'"
        @change="(e) => { rangeStart = (e.target as HTMLInputElement).value; commitRange() }"
      />
      <span class="ctrl-date-sep">至</span>
      <input
        class="ctrl-date-input"
        type="date"
        :value="rangeEnd"
        :disabled="field?.disabled"
        :aria-label="(item.label || '日期') + '结束'"
        @change="(e) => { rangeEnd = (e.target as HTMLInputElement).value; commitRange() }"
      />
    </template>
    <input
      v-else
      class="ctrl-date-input"
      type="date"
      :value="singleValue"
      :disabled="field?.disabled"
      :aria-label="item.label || '日期'"
      @change="commitSingle"
    />
  </div>
</template>

<style scoped>
.ctrl-date { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.ctrl-date-input {
  flex: 1; min-width: 120px; border: none; outline: none; background: transparent;
  font-size: 13px; color: #333; line-height: 20px;
}
.ctrl-date-input:disabled { color: #999; }
.ctrl-date-sep { font-size: 12px; color: #999; }
</style>
