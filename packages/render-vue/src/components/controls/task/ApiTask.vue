<script setup lang="ts">
/**
 * API 内联 Task — 调用真实 API（优先）或 fallback 模拟
 */
import { ref, computed } from 'vue'
import type { FormItem } from '@agentprismform/core'
import { completeTask } from '@agentprismform/render-task'
import { getTaskHandlers } from '../../../taskHandlers'

const props = defineProps<{
  item: FormItem
  field: any
  formCore: any
}>()

const loading = ref(false)
const errorMsg = ref('')

const taskType = computed(() => (props.item.props as any)?.taskType as string || '')
const handler = computed(() => getTaskHandlers()[taskType.value])

async function open() {
  if (loading.value) return
  loading.value = true
  errorMsg.value = ''

  try {
    if (handler.value) {
      // 真实 API 调用
      const result = await handler.value(props.formCore, props.item.key)
      loading.value = false
      completeTask(props.formCore, props.item.key, {
        ...result,
        _completed: true,
        _completedAt: new Date().toISOString(),
      })
    } else {
      // Fallback 模拟（未接入真实逻辑的 task）
      await new Promise(r => setTimeout(r, 800))
      loading.value = false
      completeTask(props.formCore, props.item.key, {
        code: '00',
        data: { id: `mock_${Date.now()}`, name: `模拟${props.item.label}结果` },
        _completed: true,
        _completedAt: new Date().toISOString(),
      })
    }
  } catch (e: any) {
    loading.value = false
    errorMsg.value = e?.message || '请求失败'
    // 3 秒后清除错误
    setTimeout(() => { errorMsg.value = '' }, 3000)
  }
}

const hasValue = computed(() => {
  const v = props.field?.value
  return v && typeof v === 'object' && v._completed
})
</script>

<template>
  <div class="task-api" @click="open">
    <div class="task-trigger" :class="{ completed: hasValue, loading: loading, error: !!errorMsg }">
      <span class="task-icon">{{ loading ? '⏳' : errorMsg ? '⚠️' : '🔌' }}</span>
      <span class="task-label">
        <template v-if="loading">请求中...</template>
        <template v-else-if="errorMsg">{{ errorMsg }}</template>
        <template v-else-if="hasValue">✅ 已完成</template>
        <template v-else>{{ item.placeholder || `点击获取${item.label}` }}</template>
      </span>
      <span v-if="loading" class="spinner" />
      <span v-else class="task-arrow">▸</span>
    </div>
  </div>
</template>

<style scoped>
.task-api { user-select: none; }
.task-trigger {
  display: flex; align-items: center; gap: 8px;
  padding: 10px 12px; border: 1px solid #1890ff;
  border-radius: 8px; background: #e6f7ff; cursor: pointer;
}
.task-trigger:active { background: #bae7ff; }
.task-trigger.completed { border-color: #52c41a; background: #f6ffed; }
.task-trigger.loading { opacity: 0.8; cursor: wait; }
.task-trigger.error { border-color: #e74c3c; background: #fff2f0; }
.task-icon { font-size: 18px; }
.task-label { flex: 1; font-size: 14px; color: #333; }
.task-arrow { color: #1890ff; font-size: 16px; font-weight: bold; }

.spinner {
  width: 16px; height: 16px;
  border: 2px solid #e6f7ff; border-top-color: #1890ff;
  border-radius: 50%; animation: spin 0.8s linear infinite;
}
@keyframes spin { to { transform: rotate(360deg); } }
</style>
