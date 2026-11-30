<script setup lang="ts">
/**
 * Task 控件路由 — 根据 taskCategory / taskType 分发到差异化子组件
 */
import { computed } from 'vue'
import type { FormItem } from '@agentprismform/core'
import { classifyTask } from '@agentprismform/render-task'
import SubFormTask from './task/SubFormTask.vue'
import H5JumpTask from './task/H5JumpTask.vue'
import NativeTask from './task/NativeTask.vue'
import ApiTask from './task/ApiTask.vue'
import CustomerTask from './task/CustomerTask.vue'
import InlineTask from './task/InlineTask.vue'

const props = defineProps<{
  item: FormItem
  field: any
  formCore: any
}>()

const taskComponent = computed(() => {
  const kind = classifyTask(props.item.props)
  const map: Record<string, any> = {
    subForm: SubFormTask,
    h5: H5JumpTask,
    signature: NativeTask,
    map: NativeTask,
    native: NativeTask,
    api: ApiTask,
    customer: CustomerTask,
    inline: InlineTask,
  }
  return map[kind] || SubFormTask
})
</script>

<template>
  <component :is="taskComponent" :item="item" :field="field" :formCore="formCore" />
</template>
