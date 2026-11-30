<script setup lang="ts">
import { computed, ref } from 'vue'
import type { FormItem } from '@agentprismform/core'

const props = defineProps<{ item: FormItem; field: any; formCore: any }>()
const emit = defineEmits(['change'])

type Opt = { code: string; name: string; child?: Opt[] }

const showPanel = ref(false)
const path = ref<Opt[]>([])

const roots = computed<Opt[]>(() => (props.item?.initOptions || []) as Opt[])

const currentOptions = computed(() => {
  if (path.value.length === 0) return roots.value
  return path.value[path.value.length - 1]?.child || []
})

const displayText = computed(() => {
  const val = props.field?.value
  if (!val) return ''
  if (typeof val === 'object' && val !== null) {
    if (Array.isArray((val as any).pathNames)) return (val as any).pathNames.join(' / ')
    if ((val as any).name) return String((val as any).name)
    if ((val as any).showValue) return String((val as any).showValue)
  }
  if (props.field?.showValue) return String(props.field.showValue)
  return String(val)
})

const panelTitle = computed(() => props.item.props?.dialogTitle || props.item.label || '请选择')

function openPanel() {
  if (props.field?.disabled) return
  path.value = []
  showPanel.value = true
}

function closePanel() {
  showPanel.value = false
}

function selectOption(opt: Opt) {
  const next = [...path.value, opt]
  if (opt.child && opt.child.length > 0) {
    path.value = next
    return
  }
  emit('change', {
    value: {
      code: opt.code,
      name: opt.name,
      pathCodes: next.map((n) => n.code),
      pathNames: next.map((n) => n.name),
    },
    eventType: 'pickChange',
  })
  showPanel.value = false
}

function goBack() {
  path.value = path.value.slice(0, -1)
}
</script>

<template>
  <div class="ctrl-cascader">
    <div
      class="cascader-trigger"
      :class="{ disabled: field?.disabled, placeholder: !displayText }"
      @click="openPanel"
    >
      <span>{{ displayText || item.placeholder || '请选择' }}</span>
    </div>

    <Transition name="panel">
      <div v-if="showPanel" class="cascader-overlay" @click="closePanel">
        <div class="cascader-panel" role="dialog" :aria-label="panelTitle" @click.stop>
          <div class="panel-header">
            <button
              v-if="path.length"
              type="button"
              class="panel-back"
              aria-label="返回上一级"
              @click="goBack"
            >
              ‹
            </button>
            <span class="panel-title">{{ panelTitle }}</span>
            <button type="button" class="panel-close" aria-label="关闭" @click="closePanel">×</button>
          </div>
          <div class="panel-path" v-if="path.length">
            {{ path.map((p) => p.name).join(' / ') }}
          </div>
          <div class="panel-body" role="listbox">
            <div
              v-for="opt in currentOptions"
              :key="opt.code"
              class="option-card"
              role="option"
              @click="selectOption(opt)"
            >
              <span class="option-text">{{ opt.name }}</span>
              <span class="option-arrow" v-if="opt.child?.length">›</span>
            </div>
            <div v-if="!currentOptions.length" class="option-empty">暂无选项</div>
          </div>
          <div class="safe-area-bottom" />
        </div>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.ctrl-cascader { position: relative; }
.cascader-trigger {
  display: flex; align-items: center; justify-content: space-between;
  font-size: 13px; cursor: pointer; color: #333; line-height: 20px;
}
.cascader-trigger.disabled { color: #999; cursor: not-allowed; }
.cascader-trigger.placeholder { color: #bfbfbf; }
.cascader-overlay {
  position: fixed; inset: 0; z-index: 999;
  display: flex; align-items: flex-end; justify-content: center;
  background: rgba(0, 0, 0, 0.3);
}
.cascader-panel {
  width: 100%; max-width: 500px; max-height: 60vh;
  display: flex; flex-direction: column; background: #F7F8FA;
  border-radius: 20px 20px 0 0; overflow: hidden;
}
.panel-header {
  display: flex; align-items: center; gap: 8px; padding: 14px 16px; background: #fff;
}
.panel-title { flex: 1; text-align: center; font-size: 15px; font-weight: 600; color: #333; }
.panel-back, .panel-close {
  width: 28px; height: 28px; border: none; background: transparent; font-size: 22px;
  color: #666; cursor: pointer; line-height: 1;
}
.panel-path {
  padding: 0 16px 8px; font-size: 12px; color: #1989fa; background: #fff;
}
.panel-body { overflow: auto; padding: 8px 12px 16px; }
.option-card {
  display: flex; align-items: center; justify-content: space-between;
  background: #fff; border-radius: 10px; padding: 14px 12px; margin-bottom: 8px; cursor: pointer;
}
.option-text { font-size: 14px; color: #333; }
.option-arrow { color: #bbb; font-size: 18px; }
.option-empty { text-align: center; color: #999; font-size: 13px; padding: 24px 0; }
.safe-area-bottom { height: env(safe-area-inset-bottom, 0); }
.panel-enter-active, .panel-leave-active { transition: opacity .2s ease; }
.panel-enter-active .cascader-panel,
.panel-leave-active .cascader-panel { transition: transform .2s ease; }
.panel-enter-from, .panel-leave-to { opacity: 0; }
.panel-enter-from .cascader-panel, .panel-leave-to .cascader-panel { transform: translateY(40px); }
</style>
