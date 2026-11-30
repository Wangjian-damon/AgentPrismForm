<script setup lang="ts">
/**
 * 子表单 Task — 弹出 Modal 包含 mock 字段，用户填写后确认回写
 */
import { ref, computed } from 'vue'
import type { FormItem } from '@agentprismform/core'
import { completeTask } from '@agentprismform/render-task'

const props = defineProps<{
  item: FormItem
  field: any
  formCore: any
}>()

const visible = ref(false)
const mockFields = ref<Record<string, string>>({})

// 根据 taskType 生成不同的 mock 字段
const fieldConfig = computed(() => {
  const taskType = (props.item.props as any)?.taskType as string
  const configs: Record<string, { label: string; key: string; placeholder: string }[]> = {
    contact_info: [
      { label: '联系人姓名', key: 'name', placeholder: '请输入姓名' },
      { label: '关系', key: 'relation', placeholder: '如：朋友、同事' },
      { label: '联系电话', key: 'phone', placeholder: '请输入手机号' },
    ],
    business_info: [
      { label: '企业名称', key: 'company', placeholder: '请输入企业名称' },
      { label: '经营范围', key: 'scope', placeholder: '请输入经营范围' },
    ],
    card_info_auth: [
      { label: '姓名', key: 'name', placeholder: '请输入姓名' },
      { label: '身份证号', key: 'idNumber', placeholder: '请输入身份证号' },
    ],
    default: [
      { label: '字段1', key: 'field1', placeholder: '请输入' },
      { label: '字段2', key: 'field2', placeholder: '请输入' },
    ],
  }
  return configs[taskType] || configs['default']
})

function open() {
  // 初始化空值
  mockFields.value = {}
  fieldConfig.value.forEach(f => { mockFields.value[f.key] = '' })
  visible.value = true
}

function confirm() {
  visible.value = false
  completeTask(props.formCore, props.item.key, {
    ...mockFields.value,
    _completed: true,
    _completedAt: new Date().toISOString(),
  })
}

function cancel() {
  visible.value = false
}

function onOverlayClick(e: MouseEvent) {
  e.stopPropagation()
  if (e.target === e.currentTarget) cancel()
}

const hasValue = computed(() => {
  const v = props.field?.value
  return v && typeof v === 'object' && v._completed
})
</script>

<template>
  <div class="task-subform" @click="open">
    <div class="task-trigger" :class="{ completed: hasValue }">
      <span class="task-icon">📋</span>
      <span class="task-label">{{ hasValue ? '✅ 已完成' : (item.placeholder || '点击填写子表单') }}</span>
      <span class="task-arrow">▸</span>
    </div>

    <!-- Modal -->
    <div v-if="visible" class="modal-overlay" @click="onOverlayClick">
      <div class="modal-card">
        <div class="modal-header">
          <span>{{ item.label || '子表单' }}</span>
          <button class="modal-close" @click="cancel">✕</button>
        </div>
        <div class="modal-body">
          <div v-for="f in fieldConfig" :key="f.key" class="modal-field">
            <label>{{ f.label }}</label>
            <input
              v-model="mockFields[f.key]"
              :placeholder="f.placeholder"
              class="modal-input"
            />
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn-cancel" @click="cancel">取消</button>
          <button class="btn-confirm" @click="confirm">确认</button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.task-subform { user-select: none; }
.task-trigger {
  display: flex; align-items: center; gap: 8px;
  padding: 10px 12px; border: 1px solid #722ed1;
  border-radius: 8px; background: #f9f0ff; cursor: pointer;
}
.task-trigger:active { background: #efdbff; }
.task-trigger.completed { border-color: #52c41a; background: #f6ffed; }
.task-icon { font-size: 18px; }
.task-label { flex: 1; font-size: 14px; color: #333; }
.task-arrow { color: #722ed1; font-size: 16px; font-weight: bold; }

/* Modal */
.modal-overlay {
  position: fixed; inset: 0; background: rgba(0,0,0,0.45);
  display: flex; align-items: flex-end; justify-content: center;
  z-index: 1000;
}
.modal-card {
  width: 100%; max-width: 480px; max-height: 70vh;
  background: #fff; border-radius: 16px 16px 0 0; overflow: auto;
}
.modal-header {
  display: flex; justify-content: space-between; align-items: center;
  padding: 16px 20px; border-bottom: 1px solid #f0f0f0;
  font-size: 16px; font-weight: 600;
}
.modal-close { border: none; background: none; font-size: 18px; cursor: pointer; color: #999; }
.modal-body { padding: 16px 20px; }
.modal-field { margin-bottom: 14px; }
.modal-field label { display: block; font-size: 13px; color: #666; margin-bottom: 6px; }
.modal-input {
  width: 100%; padding: 10px 12px; border: 1px solid #d9d9d9;
  border-radius: 6px; font-size: 14px; box-sizing: border-box;
}
.modal-input:focus { outline: none; border-color: #722ed1; }
.modal-footer {
  display: flex; gap: 12px; padding: 16px 20px; border-top: 1px solid #f0f0f0;
}
.btn-cancel {
  flex: 1; padding: 12px; border: 1px solid #d9d9d9;
  border-radius: 8px; background: #fff; font-size: 14px; cursor: pointer;
}
.btn-confirm {
  flex: 1; padding: 12px; border: none; border-radius: 8px;
  background: #722ed1; color: #fff; font-size: 14px; cursor: pointer;
}
</style>
