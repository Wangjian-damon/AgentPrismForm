<script setup lang="ts">
/**
 * H5 跳转 Task — 模拟跳转到外部 H5 页面，模拟返回后回写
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

const h5Url = computed(() => {
  return (props.item.props as any)?.h5link
    || (props.item.props as any)?.taxLink
    || 'https://example.com/task'
})

function open() {
  showConfirm.value = true
}

function confirm() {
  showConfirm.value = false
  // 模拟：实际场景中 window.open / location.href 跳转，回来后回写
  // Demo 里直接模拟一个返回结果
  setTimeout(() => {
    completeTask(props.formCore, props.item.key, {
      url: h5Url.value,
      _completed: true,
      _completedAt: new Date().toISOString(),
      _mock: '模拟 H5 跳转已返回',
    })
  }, 500)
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
  <div class="task-h5" @click="open">
    <div class="task-trigger" :class="{ completed: hasValue }">
      <span class="task-icon">🌐</span>
      <span class="task-label">{{ hasValue ? '✅ 已完成' : (item.placeholder || '点击跳转 H5 页面') }}</span>
      <span class="task-badge">H5</span>
      <span class="task-arrow">▸</span>
    </div>

    <!-- 确认弹窗 -->
    <div v-if="showConfirm" class="modal-overlay" @click="onOverlayClick($event, cancel)">
      <div class="confirm-card">
        <div class="confirm-icon">🌐</div>
        <div class="confirm-title">即将跳转到外部页面</div>
        <div class="confirm-url">{{ h5Url }}</div>
        <div class="confirm-hint">（Demo 模拟：实际将打开外部链接）</div>
        <div class="confirm-actions">
          <button class="btn-cancel" @click="cancel">取消</button>
          <button class="btn-confirm" @click="confirm">确认跳转</button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.task-h5 { user-select: none; }
.task-trigger {
  display: flex; align-items: center; gap: 8px;
  padding: 10px 12px; border: 1px solid #13c2c2;
  border-radius: 8px; background: #e6fffb; cursor: pointer;
}
.task-trigger:active { background: #b5f5ec; }
.task-trigger.completed { border-color: #52c41a; background: #f6ffed; }
.task-icon { font-size: 18px; }
.task-label { flex: 1; font-size: 14px; color: #333; }
.task-badge {
  font-size: 10px; color: #fff; background: #13c2c2;
  padding: 2px 6px; border-radius: 8px;
}
.task-arrow { color: #13c2c2; font-size: 16px; font-weight: bold; }

/* Confirm modal */
.modal-overlay {
  position: fixed; inset: 0; background: rgba(0,0,0,0.45);
  display: flex; align-items: center; justify-content: center;
  z-index: 1000;
}
.confirm-card {
  width: 300px; background: #fff; border-radius: 12px;
  padding: 24px; text-align: center;
}
.confirm-icon { font-size: 40px; margin-bottom: 12px; }
.confirm-title { font-size: 16px; font-weight: 600; margin-bottom: 8px; }
.confirm-url {
  font-size: 12px; color: #999; word-break: break-all;
  margin-bottom: 8px; background: #f5f5f5; padding: 6px 10px;
  border-radius: 4px;
}
.confirm-hint { font-size: 11px; color: #faad14; margin-bottom: 20px; }
.confirm-actions { display: flex; gap: 12px; }
.btn-cancel {
  flex: 1; padding: 10px; border: 1px solid #d9d9d9;
  border-radius: 8px; background: #fff; font-size: 14px; cursor: pointer;
}
.btn-confirm {
  flex: 1; padding: 10px; border: none; border-radius: 8px;
  background: #13c2c2; color: #fff; font-size: 14px; cursor: pointer;
}
</style>
