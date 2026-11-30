<script setup lang="ts">
/**
 * 桥接 form-render-vue FormItem 契约（ResolvedFormItem）→ ModernFormItem（FormItem）。
 */
import { computed } from 'vue'
import type { FormCore } from '@agentprismform/core'
import type { ResolvedFormItem } from '@agentprismform/render'
import ModernFormItem from './ModernFormItem.vue'

const props = defineProps<{
  item: ResolvedFormItem | { raw?: any; key: string; type: string }
  field: any
  formCore: FormCore
}>()

const rawItem = computed(() => {
  const it = props.item as any
  return it?.raw || it
})
</script>

<template>
  <ModernFormItem :item="rawItem" :field="field" :formCore="formCore" />
</template>
