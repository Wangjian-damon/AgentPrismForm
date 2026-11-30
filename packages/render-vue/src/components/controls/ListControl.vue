<script setup lang="ts">
import { computed } from 'vue'
import type { FormItem } from '@agentprismform/core'

const props = defineProps<{ item: FormItem; field: any; formCore: any }>()
const emit = defineEmits(['change'])

const rows = computed<Record<string, any>[]>(() =>
  Array.isArray(props.field?.value) ? props.field.value : [],
)

const subItems = computed(() => props.item.subItems ?? [])
const minItems = computed(() => props.item.listMeta?.minItems ?? 1)
const maxItems = computed(() => props.item.listMeta?.maxItems)
const canAdd = computed(() => maxItems.value === undefined || rows.value.length < maxItems.value)
const canRemove = computed(() => props.item.listMeta?.removable !== false && rows.value.length > minItems.value)
const collectionErrors = computed<Record<string, string>>(
  () => props.field?.collectionErrors ?? {},
)

function rowValue(index: number, subItem: FormItem): any {
  return rows.value[index]?.[subItem.key] ?? ''
}

function optionCode(value: any): string {
  if (value && typeof value === 'object') return value.code || ''
  return value == null ? '' : String(value)
}

function updateRow(index: number, subItem: FormItem, value: any): void {
  const next = rows.value.map((row) => ({ ...row }))
  next[index] = { ...(next[index] ?? {}), [subItem.key]: value }
  emit('change', { value: next, eventType: 'inputBlur' })
}

function updateText(index: number, subItem: FormItem, event: Event): void {
  const target = event.target as HTMLInputElement
  updateRow(index, subItem, target.value.trim())
}

function updateSelect(index: number, subItem: FormItem, event: Event): void {
  const target = event.target as HTMLSelectElement
  const option = (subItem.initOptions ?? []).find((candidate) => candidate.code === target.value)
  updateRow(index, subItem, option ? { code: option.code, name: option.name } : '')
}

function addRow(): void {
  if (!canAdd.value || props.field?.disabled) return
  emit('change', { value: [...rows.value, {}], eventType: 'inputChange' })
}

function removeRow(index: number): void {
  if (!canRemove.value || props.field?.disabled) return
  emit('change', {
    value: rows.value.filter((_row, rowIndex) => rowIndex !== index),
    eventType: 'inputChange',
  })
}

function errorFor(index: number, key: string): string | undefined {
  return collectionErrors.value[`${props.item.key}[${index}].${key}`]
}
</script>

<template>
  <div class="ctrl-list" :class="{ disabled: field?.disabled }">
    <article v-for="(row, index) in rows" :key="index" class="list-row">
      <div class="list-row-head">
        <strong>联系人 {{ index + 1 }}</strong>
        <button
          v-if="item.listMeta?.removable !== false"
          type="button"
          class="remove-button"
          :disabled="!canRemove || field?.disabled"
          @click="removeRow(index)"
        >
          删除
        </button>
      </div>

      <label v-for="subItem in subItems" :key="subItem.key" class="list-field">
        <span class="list-field-label" :class="{ required: subItem.required }">
          {{ subItem.label || subItem.key }}
        </span>
        <select
          v-if="subItem.type === 'select' || subItem.type === 'cascader'"
          class="list-input"
          :value="optionCode(rowValue(index, subItem))"
          :disabled="field?.disabled || subItem.disabled"
          @change="updateSelect(index, subItem, $event)"
        >
          <option value="">{{ subItem.placeholder || '请选择' }}</option>
          <option v-for="option in subItem.initOptions || []" :key="option.code" :value="option.code">
            {{ option.name }}
          </option>
        </select>
        <input
          v-else
          class="list-input"
          :type="subItem.type === 'number' ? 'number' : subItem.type === 'phone' ? 'tel' : 'text'"
          :value="rowValue(index, subItem)"
          :placeholder="subItem.placeholder || '请输入'"
          :disabled="field?.disabled || subItem.disabled"
          @blur="updateText(index, subItem, $event)"
        />
        <span v-if="errorFor(index, subItem.key)" class="list-error">
          {{ errorFor(index, subItem.key) }}
        </span>
      </label>
    </article>

    <p v-if="Object.keys(collectionErrors).length" class="list-summary-error">
      请修改重复或冲突的联系人手机号。
    </p>

    <button
      type="button"
      class="add-button"
      :disabled="!canAdd || field?.disabled"
      @click="addRow"
    >
      {{ item.listMeta?.addButtonText || '+ 添加联系人' }}
    </button>
    <p class="list-hint">{{ minItems }}–{{ maxItems ?? '∞' }} 项，当前 {{ rows.length }} 项</p>
  </div>
</template>

<style scoped>
.ctrl-list { display: grid; gap: 10px; }
.ctrl-list.disabled { opacity: .65; }
.list-row {
  padding: 12px; border: 1px solid #dbe4ec; border-radius: 12px;
  background: #fbfdff;
}
.list-row-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 8px; color: #29465d; font-size: 13px; }
.list-field { display: grid; gap: 4px; margin-top: 9px; }
.list-field-label { color: #687887; font-size: 12px; }
.list-field-label.required::before { content: '* '; color: #e74c3c; }
.list-input { width: 100%; padding: 8px 9px; color: #17212b; background: #fff; border: 1px solid #cfdbe5; border-radius: 7px; font: inherit; font-size: 13px; }
.list-input:focus { outline: 2px solid #b9d8ef; border-color: #6eaed8; }
.list-input:disabled { color: #8996a2; background: #f2f5f7; }
.remove-button, .add-button { border: 0; border-radius: 7px; cursor: pointer; font-size: 12px; }
.remove-button { padding: 5px 8px; color: #9f2d20; background: #fee4df; }
.add-button { padding: 9px 12px; color: #155e4a; background: #e5f5ef; }
.remove-button:disabled, .add-button:disabled { cursor: not-allowed; opacity: .45; }
.list-error, .list-summary-error { color: #b42318; font-size: 12px; line-height: 1.45; }
.list-summary-error { margin: 0; padding: 8px 10px; background: #fff0ee; border-radius: 7px; }
.list-hint { margin: 0; color: #718090; font-size: 11px; }
</style>
