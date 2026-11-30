<script setup lang="ts">
import { ref, computed } from 'vue'
import type { FormItem } from '@agentprismform/core'

const props = defineProps<{ item: FormItem; field: any; formCore: any }>()
const emit = defineEmits(['change'])

const showPanel = ref(false)

const options = computed(() => {
  const opts = props.item?.initOptions || []
  const val = props.field?.value
  if (!val) return opts
  return opts.map((o: any) => ({
    ...o,
    _selected: props.item.props?.isSingle !== false
      ? val?.code === o.code
      : Array.isArray(val) ? val.some((v: any) => v.code === o.code) : val === o.code,
  }))
})

const displayText = computed(() => {
  const val = props.field?.value
  if (!val) return ''
  if (typeof val === 'object' && val.name) return val.name
  if (props.field?.showValue) return props.field.showValue
  return String(val)
})

const panelTitle = computed(() => props.item.props?.dialogTitle || '请选择')

function openPanel() {
  if (props.field?.disabled) return
  showPanel.value = true
}

function closePanel() {
  showPanel.value = false
}

function selectOption(opt: any) {
  const isSingle = props.item.props?.isSingle !== false
  if (isSingle) {
    emit('change', { value: { code: opt.code, name: opt.name }, eventType: 'pickChange' })
    showPanel.value = false
  }
}
</script>

<template>
  <div class="ctrl-select">
    <!-- 触发器 -->
    <div
      class="select-trigger"
      :class="{ disabled: field?.disabled, placeholder: !displayText }"
      @click="openPanel"
    >
      <span>{{ displayText || item.placeholder || '请选择' }}</span>
    </div>

    <!-- 遮罩 + 底部弹窗 -->
    <Transition name="panel">
      <div v-if="showPanel" class="select-overlay" @click="closePanel">
        <div class="select-panel" role="dialog" aria-label="选择选项" @click.stop>
          <!-- 头部 -->
          <div class="panel-header">
            <span class="panel-title">{{ panelTitle }}</span>
            <button class="panel-close" @click="closePanel" aria-label="关闭">×</button>
          </div>

          <!-- 选项列表 -->
          <div class="panel-body" role="listbox">
            <div
              v-for="opt in options"
              :key="opt.code"
              class="option-card"
              :class="{ 'option-selected': opt._selected }"
              role="option"
              :aria-selected="opt._selected"
              @click="selectOption(opt)"
            >
              <span class="option-text">{{ opt.name }}</span>
              <span class="option-btn" :class="{ 'option-btn-selected': opt._selected }">
                {{ opt._selected ? '✓ 已选' : '选择' }}
              </span>
            </div>
          </div>

          <!-- iOS 安全区占位 -->
          <div class="safe-area-bottom" />
        </div>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
/* ===== 触发器 ===== */
.ctrl-select { position: relative; }
.select-trigger {
  display: flex; align-items: center; justify-content: space-between;
  font-size: 13px; cursor: pointer; color: #333; line-height: 20px;
}
.select-trigger.disabled { background: #f5f5f5; color: #999; cursor: not-allowed; }
.select-trigger.placeholder { color: #bfbfbf; }

/* ===== 遮罩 ===== */
.select-overlay {
  position: fixed; inset: 0; z-index: 999;
  display: flex; align-items: flex-end; justify-content: center;
  background: rgba(0, 0, 0, 0.3);
}

/* ===== 底部弹窗面板 ===== */
.select-panel {
  width: 100%; max-width: 500px; max-height: 60vh;
  display: flex; flex-direction: column;
  background: #F7F8FA;
  border-radius: 20px 20px 0 0;
  overflow: hidden;
}

/* ===== 头部 ===== */
.panel-header {
  display: flex; justify-content: space-between; align-items: center;
  padding: 14px 20px 10px;
  flex-shrink: 0;
}
.panel-title {
  font-size: 16px; font-weight: 500; color: #1A1A1A;
}
.panel-close {
  width: 32px; height: 32px; display: flex; align-items: center; justify-content: center;
  font-size: 24px; color: #999; background: none; border: none; cursor: pointer;
  border-radius: 50%; line-height: 1;
}
.panel-close:active { background: rgba(0, 0, 0, 0.05); }

/* ===== 选项列表 ===== */
.panel-body {
  flex: 1; overflow-y: auto;
  box-sizing: border-box;
  padding: 0 16px 8px;
  display: flex; flex-direction: column; gap: 8px;
}

/* ===== 选项卡片 ===== */
.option-card {
  display: flex; justify-content: space-between; align-items: center;
  flex-shrink: 0;
  padding: 12px;
  background: #FFFFFF;
  border-radius: 12px;
  border: 2px solid transparent;
  cursor: pointer;
  transition: border-color 0.2s ease, background 0.2s ease;
  min-height: 44px;
}
.option-card:active { background: #F5F5F5; }
.option-card.option-selected {
  border-color: #1677FF;
  background: #E6F4FF;
}

.option-text {
  font-size: 15px; font-weight: 400; color: #1A1A1A;
  flex: 1; min-width: 0;
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}

/* ===== 选择按钮 ===== */
.option-btn {
  flex-shrink: 0; margin-left: 12px;
  padding: 6px 12px;
  font-size: 13px; color: #666666;
  background: #F2F3F5;
  border-radius: 8px;
  transition: background 0.2s ease, color 0.2s ease;
}
.option-btn.option-btn-selected {
  background: #1677FF;
  color: #FFFFFF;
}

/* ===== iOS 安全区 ===== */
.safe-area-bottom {
  height: env(safe-area-inset-bottom, 0px);
  flex-shrink: 0;
}

/* ===== 入场/离场动画 ===== */
.panel-enter-active,
.panel-leave-active {
  transition: opacity 0.25s ease;
}
.panel-enter-active .select-panel,
.panel-leave-active .select-panel {
  transition: transform 0.25s ease;
}

.panel-enter-from { opacity: 0; }
.panel-enter-from .select-panel { transform: translateY(20px); }

.panel-leave-to { opacity: 0; }
.panel-leave-to .select-panel { transform: translateY(20px); }
</style>
