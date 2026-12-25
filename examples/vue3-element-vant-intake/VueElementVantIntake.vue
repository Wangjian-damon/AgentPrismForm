<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { createIntakeController, type IntakeControllerSnapshot } from '@agentprismform/intent-fill/browser'

const emit = defineEmits<{ (e: 'complete', payload: Record<string, unknown>): void }>()
const utterance = ref('')
const controller = createIntakeController({
  schema: {
    type: 'object',
    title: 'Enterprise Contact',
    required: ['full_name', 'mobile', 'agree_terms'],
    properties: {
      full_name: { type: 'string', title: 'Contact Name' },
      mobile: { type: 'string', format: 'tel', title: 'Mobile Phone' },
      email: { type: 'string', format: 'email', title: 'Email' },
      agree_terms: { type: 'boolean', title: 'I accept the terms', 'x-prism-type': 'agreement' },
    },
  },
  onComplete: (res) => emit('complete', res.data),
})

const snap = ref<IntakeControllerSnapshot>(controller.getSnapshot())
let off: (() => void) | null = null
onMounted(() => {
  off = controller.subscribe((next) => { snap.value = next })
  void controller.actions.start()
})
onBeforeUnmount(() => {
  off?.()
  controller.destroy()
})

const fields = computed(() => snap.value.state?.allGroups.flatMap((g) => g.fields) ?? [])
const runFill = () => {
  if (utterance.value.trim()) void controller.actions.ingestText(utterance.value)
}
</script>

<template>
  <!-- Swap native inputs for <el-input> (Element Plus) or <van-field> (Vant) seamlessly -->
  <section style="max-width:480px;display:grid;gap:12px">
    <div style="display:flex;gap:8px">
      <input v-model="utterance" placeholder="e.g. Lin Xiaohe, 13800138000, lin@acme.io" style="flex:1;padding:8px" />
      <button type="button" @click="runFill">AI Fill</button>
    </div>
    <div v-for="f in fields" :key="f.key" style="display:grid;gap:4px">
      <label>{{ f.label }} <small v-if="f.isSovereign">[Human-Only]</small></label>
      <input
        v-if="f.type === 'agreement' || f.type === 'switch'"
        type="checkbox"
        :checked="Boolean(f.value) && f.value !== '0'"
        @change="controller.actions.editField(f.key, ($event.target as HTMLInputElement).checked)"
      />
      <input
        v-else
        :value="f.value ?? ''"
        @input="controller.actions.editField(f.key, ($event.target as HTMLInputElement).value)"
      />
      <span v-if="f.errMsg" style="color:#dc2626;font-size:12px">{{ f.errMsg }}</span>
    </div>
    <button type="button" @click="controller.actions.finalize(true)">Validate &amp; Submit</button>
  </section>
</template>
