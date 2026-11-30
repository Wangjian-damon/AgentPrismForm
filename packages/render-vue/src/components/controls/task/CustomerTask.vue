<script setup lang="ts">
/**
 * SDK/本地 Task — 模拟调用设备能力（活体检测、人脸验证）
 */
import { ref, computed } from 'vue'
import type { FormItem } from '@agentprismform/core'
import { completeTask } from '@agentprismform/render-task'

const props = defineProps<{
  item: FormItem
  field: any
  formCore: any
}>()

const loading = ref(false)
const progress = ref(0)

const taskType = computed(() => (props.item.props as any)?.taskType as string || '')

function open() {
  if (loading.value) return
  loading.value = true
  progress.value = 0

  // 模拟 SDK 检测过程
  const timer = setInterval(() => {
    progress.value += 20
    if (progress.value >= 100) {
      clearInterval(timer)
      loading.value = false
      completeTask(props.formCore, props.item.key, {
        score: Math.floor(Math.random() * 30) + 70,
        passed: true,
        _completed: true,
        _completedAt: new Date().toISOString(),
      })
    }
  }, 400)
}

const hasValue = computed(() => {
  const v = props.field?.value
  return v && typeof v === 'object' && v._completed
})

const icon = computed(() => taskType.value === 'face_verify_sign' ? '👤' : '📷')
</script>

<template>
  <div class="task-customer" @click="open">
    <div class="task-trigger" :class="{ completed: hasValue, loading: loading }">
      <span class="task-icon">{{ icon }}</span>
      <span class="task-label">
        {{ loading ? '检测中...' : (hasValue ? '✅ 已完成' : (item.placeholder || `点击启动${item.label}`)) }}
      </span>
      <span class="task-badge">SDK</span>
    </div>

    <!-- Progress overlay -->
    <div v-if="loading" class="progress-bar">
      <div class="progress-fill" :style="{ width: progress + '%' }" />
    </div>
  </div>
</template>

<style scoped>
.task-customer { user-select: none; }
.task-trigger {
  display: flex; align-items: center; gap: 8px;
  padding: 10px 12px; border: 1px solid #52c41a;
  border-radius: 8px; background: #f6ffed; cursor: pointer;
}
.task-trigger:active { background: #d9f7be; }
.task-trigger.completed { border-color: #52c41a; background: #f6ffed; }
.task-trigger.loading { opacity: 0.8; cursor: wait; }
.task-icon { font-size: 18px; }
.task-label { flex: 1; font-size: 14px; color: #333; }
.task-badge {
  font-size: 10px; color: #fff; background: #52c41a;
  padding: 2px 6px; border-radius: 8px;
}

.progress-bar {
  margin-top: 6px; height: 4px; background: #e8e8e8;
  border-radius: 2px; overflow: hidden;
}
.progress-fill {
  height: 100%; background: #52c41a;
  border-radius: 2px; transition: width 0.3s ease;
}
</style>
