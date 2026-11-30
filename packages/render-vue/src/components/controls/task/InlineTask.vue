<script setup lang="ts">
/**
 * inline 内联 Task — 特殊内联操作（如复制链接）
 */
import { ref, computed } from 'vue'
import type { FormItem } from '@agentprismform/core'
import { completeTask } from '@agentprismform/render-task'

const props = defineProps<{
  item: FormItem
  field: any
  formCore: any
}>()

const showConfirm = ref(false)
const link = computed(() => (props.item.props as any)?.taxLink || `https://tax.example.com/copy?id=${Date.now()}`)

function open() {
  showConfirm.value = true
}

function confirm() {
  showConfirm.value = false
  // 模拟复制链接
  navigator.clipboard?.writeText(link.value).catch(() => {})
  completeTask(props.formCore, props.item.key, {
    copied: true,
    url: link.value,
    _completed: true,
    _completedAt: new Date().toISOString(),
  })
}

function cancel() {
  showConfirm.value = false
}

function onOverlayClick(e: MouseEvent, close: () => void) {
  e.stopPropagation()
  if (e.target === e.currentTarget) close()
}

const hasValue = computed(() => {
  const v = props.field?.value
  return v && typeof v === 'object' && v._completed
})
</script>

<template>
  <div class="task-inline" @click="open">
    <div class="task-trigger" :class="{ completed: hasValue }">
      <span class="task-icon">🔗</span>
      <span class="task-label">{{ hasValue ? '✅ 已复制' : (item.placeholder || '复制链接') }}</span>
      <span class="task-badge">inline</span>
    </div>

    <!-- Confirm -->
    <div v-if="showConfirm" class="modal-overlay" @click="onOverlayClick($event, cancel)">
      <div class="inline-card">
        <div class="inline-icon">🔗</div>
        <div class="inline-title">复制链接</div>
        <div class="inline-link">{{ link }}</div>
        <div class="inline-hint">（Demo 模拟：实际将复制并跳转）</div>
        <div class="inline-actions">
          <button class="btn-cancel" @click="cancel">取消</button>
          <button class="btn-confirm" @click="confirm">复制并完成</button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.task-inline { user-select: none; }
.task-trigger {
  display: flex; align-items: center; gap: 8px;
  padding: 10px 12px; border: 1px solid #595959;
  border-radius: 8px; background: #fafafa; cursor: pointer;
}
.task-trigger:active { background: #f0f0f0; }
.task-trigger.completed { border-color: #52c41a; background: #f6ffed; }
.task-icon { font-size: 18px; }
.task-label { flex: 1; font-size: 14px; color: #333; }
.task-badge {
  font-size: 10px; color: #fff; background: #595959;
  padding: 2px 6px; border-radius: 8px;
}

/* Modal */
.modal-overlay {
  position: fixed; inset: 0; background: rgba(0,0,0,0.45);
  display: flex; align-items: center; justify-content: center;
  z-index: 1000;
}
.inline-card {
  width: 280px; background: #fff; border-radius: 12px;
  padding: 24px; text-align: center;
}
.inline-icon { font-size: 40px; margin-bottom: 12px; }
.inline-title { font-size: 16px; font-weight: 600; margin-bottom: 8px; }
.inline-link {
  font-size: 12px; color: #999; word-break: break-all;
  margin-bottom: 8px; background: #f5f5f5; padding: 6px 10px;
  border-radius: 4px;
}
.inline-hint { font-size: 11px; color: #faad14; margin-bottom: 20px; }
.inline-actions { display: flex; gap: 12px; }
.btn-cancel {
  flex: 1; padding: 10px; border: 1px solid #d9d9d9;
  border-radius: 8px; background: #fff; font-size: 14px; cursor: pointer;
}
.btn-confirm {
  flex: 1; padding: 10px; border: none; border-radius: 8px;
  background: #595959; color: #fff; font-size: 14px; cursor: pointer;
}
</style>
