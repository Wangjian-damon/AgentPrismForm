<script setup lang="ts">
import { computed, inject, unref, type Component, type ComputedRef } from 'vue'
import type { FormCore } from '@agentprismform/core'
import type { ResolvedFormGroup } from '@agentprismform/render'
import DefaultFormItem from './FormItem.vue'

const props = defineProps<{
  group: ResolvedFormGroup
  fields: Record<string, any>
  formCore: FormCore
}>()

const injectedItem = inject<Component | ComputedRef<Component> | undefined>(
  'FormItemComponent',
  undefined,
)
const FormItemComp = computed(
  () => (injectedItem ? unref(injectedItem) : DefaultFormItem) as Component,
)

const visibleItems = computed(() =>
  props.group.items.filter((item) => {
    const field = props.fields[item.key]
    return !field || field.visible
  }),
)
</script>

<template>
  <div class="form-group">
    <div class="group-body">
      <component
        :is="FormItemComp"
        v-for="item in visibleItems"
        :key="item.key"
        :item="item"
        :field="fields[item.key]"
        :formCore="formCore"
      />
    </div>
  </div>
</template>

<style scoped>
.form-group {
  background: #fff; margin: 8px 12px; border-radius: 12px; overflow: hidden;
  box-shadow: 0 1px 4px rgba(0,0,0,0.04);
}
.group-body { padding: 0; }
</style>
