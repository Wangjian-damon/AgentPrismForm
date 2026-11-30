<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import type { FormItem } from '@agentprismform/core'

const props = defineProps<{ item: FormItem; field: any; formCore: any }>()
const emit = defineEmits(['change'])

const inputValue = ref('')
const results = ref<any[]>([])
const showDropdown = ref(false)
const loading = ref(false)
// 标记用户是否正在主动输入
const isEditing = ref(false)
const searchApiId = computed(() => props.item.props?.searchApi || '')

// 下拉定位信息
const wrapRef = ref<HTMLElement | null>(null)
const dropdownStyle = ref<Record<string, string>>({})

// 外部值变化时同步输入框（仅当非编辑状态）
watch(() => props.field?.value, (v) => {
  if (isEditing.value) return
  if (v && typeof v === 'object' && v.name) {
    inputValue.value = v.name
  } else if (typeof v === 'string' && v) {
    inputValue.value = v
  } else {
    inputValue.value = ''
  }
}, { immediate: true })

const displayText = computed(() => {
  const val = props.field?.value
  if (!val) return ''
  if (typeof val === 'object' && val.name) return val.name
  if (props.field?.showValue) return props.field.showValue
  return String(val)
})

function updateDropdownPosition() {
  if (!wrapRef.value) return
  const rect = wrapRef.value.getBoundingClientRect()
  dropdownStyle.value = {
    position: 'fixed',
    top: `${rect.bottom + 2}px`,
    left: `${rect.left}px`,
    width: `${rect.width}px`,
  }
}

let debounceTimer: any = null
function onInput(e: Event) {
  const target = e.target as HTMLInputElement
  inputValue.value = target.value
  isEditing.value = true

  if (debounceTimer) clearTimeout(debounceTimer)
  debounceTimer = setTimeout(() => {
    if (inputValue.value.trim()) {
      doSearch(inputValue.value.trim())
    } else {
      results.value = []
      showDropdown.value = false
    }
  }, 200)
}

async function doSearch(keyword: string) {
  if (!searchApiId.value) return

  loading.value = true
  try {
    // additionParams 模板引用 keywords → 传入 { keywords: ... }
    const res = await props.formCore.fetchApi(searchApiId.value, { keywords: keyword })
    // 搜索结果通常在 res.data 中，也可能是数组
    const data = Array.isArray(res) ? res : (res?.data || res?.list || [])
    results.value = data
    if (data.length > 0) {
      updateDropdownPosition()
      showDropdown.value = true
    }
  } catch {
    results.value = []
    showDropdown.value = false
  } finally {
    loading.value = false
  }
}

function selectResult(opt: any) {
  emit('change', { value: opt.name, eventType: 'searchChange' })
  inputValue.value = opt.name
  isEditing.value = false
  showDropdown.value = false
}

function onFocus() {
  // 仅当有结果且非失焦后短时间内才恢复展示
  if (results.value.length > 0 && inputValue.value) {
    updateDropdownPosition()
    showDropdown.value = true
  }
}

function onBlur() {
  showDropdown.value = false
  results.value = []
  if (isEditing.value) {
    emit('change', { value: inputValue.value.trim(), eventType: 'inputBlur' })
  }
  isEditing.value = false
}
</script>

<template>
  <div class="ctrl-search">
    <div ref="wrapRef" class="search-input-wrap">
      <input
        class="search-input"
        type="text"
        :value="inputValue"
        :placeholder="item.placeholder || '请输入关键词搜索'"
        :disabled="field?.disabled"
        @input="onInput"
        @focus="onFocus"
        @blur="onBlur"
      />
      <span v-if="loading" class="search-icon loading">⏳</span>
    </div>

    <!-- 下拉结果列表 — Teleport 到 body，fixed 定位避免被父容器裁剪 -->
    <Teleport to="body">
      <div
        v-if="showDropdown && results.length > 0"
        class="search-dropdown"
        :style="dropdownStyle"
      >
        <div
          v-for="opt in results"
          :key="opt.code"
          class="search-result-item"
          @mousedown.prevent
          @click="selectResult(opt)"
        >
          <span class="result-name">{{ opt.name }}</span>
          <span v-if="opt.code" class="result-code">{{ opt.code }}</span>
        </div>
      </div>
    </Teleport>

    <div v-if="!searchApiId" class="search-hint">
      ⚠ 未配置 searchApi
    </div>
  </div>
</template>

<style scoped>
.ctrl-search { position: relative; }
.search-input-wrap { position: relative; display: flex; align-items: center; }
.search-input {
  width: 100%; padding: 0;
  border: none; font-size: 13px; outline: none; background: transparent; color: #333; line-height: 20px;
}
.search-input::placeholder { color: #bfbfbf; }
.search-input:focus { border-color: #1890ff; }
.search-input:disabled { background: #f5f5f5; color: #999; }
.search-icon {
  position: absolute; right: 10px; top: 50%; transform: translateY(-50%);
  font-size: 14px; cursor: pointer;
}
.search-icon.loading { animation: spin 1s linear infinite; }
@keyframes spin { from { transform: translateY(-50%) rotate(0deg); } to { transform: translateY(-50%) rotate(360deg); } }

/* 下拉样式通过 Teleport 渲染到 body，使用非 scoped 样式 */
</style>

<style>
.search-dropdown {
  z-index: 9999;
  background: #fff; border: 1px solid #e8e8e8;
  border-radius: 0 0 8px 8px; max-height: 200px; overflow-y: auto;
  box-shadow: 0 4px 12px rgba(0,0,0,0.1);
}
.search-result-item {
  display: flex; justify-content: space-between; align-items: center;
  padding: 12px 16px; cursor: pointer; border-bottom: 1px solid #f5f5f5;
}
.search-result-item:last-child { border-bottom: none; }
.search-result-item:active { background: #e6f7ff; }
.result-name { font-size: 14px; color: #333; }
.result-code { font-size: 12px; color: #999; }
.search-hint { font-size: 11px; color: #faad14; margin-top: 4px; }
</style>
