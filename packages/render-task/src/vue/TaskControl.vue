<script setup lang="ts">
import { computed } from 'vue'
import type { FormItem } from '@agentprismform/core'
import { classifyTask } from '../helpers'
import SubFormTask from './components/SubFormTask.vue'
import H5JumpTask from './components/H5JumpTask.vue'
import NativeTask from './components/NativeTask.vue'
import ApiTask from './components/ApiTask.vue'
import CustomerTask from './components/CustomerTask.vue'
import InlineTask from './components/InlineTask.vue'

const props = defineProps<{ item: FormItem; field: any; formCore: any }>()

const taskComponent = computed(() => {
  const kind = classifyTask(props.item.props)
  const map: Record<string, any> = { subForm: SubFormTask, h5: H5JumpTask, native: NativeTask, api: ApiTask, customer: CustomerTask, inline: InlineTask }
  return map[kind] || SubFormTask
})
</script>

<template>
  <component :is="taskComponent" :item="item" :field="field" :formCore="formCore" />
</template>
