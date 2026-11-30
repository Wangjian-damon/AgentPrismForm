<script setup lang="ts">
import { computed, inject, ref, unref, watch } from 'vue'
import { MODERN_LOCALE_KEY, getModernMessages, normalizeModernLocale } from './skins'

const props = defineProps<{
  visible: boolean
  title: string
  confirmText?: string
  cancelText?: string
  showConfirm?: boolean
  searchable?: boolean
  searchPlaceholder?: string
}>()

const injectedLocale = inject(MODERN_LOCALE_KEY, 'zh-CN')
const msg = computed(() => getModernMessages(normalizeModernLocale(unref(injectedLocale))))

const emit = defineEmits<{
  (e: 'update:visible', v: boolean): void
  (e: 'confirm'): void
  (e: 'cancel'): void
  (e: 'search', q: string): void
}>()

const query = ref('')

watch(
  () => props.visible,
  (open) => {
    if (!open) {
      query.value = ''
      emit('search', '')
    }
  },
)

function onInput(e: Event) {
  const val = (e.target as HTMLInputElement).value
  query.value = val
  emit('search', val)
}

function close() {
  emit('update:visible', false)
  emit('cancel')
}

function confirm() {
  emit('confirm')
}

const hasConfirm = computed(() => props.showConfirm === true)
</script>

<template>
  <Teleport to="body">
    <div v-if="visible" class="fs-sheet-mask" @click.self="close">
      <div class="fs-sheet" role="dialog" :aria-label="title">
        <div class="fs-sheet__handle" />
        <div class="fs-sheet__header">
          <button type="button" class="fs-sheet__action" @click="close">
            {{ cancelText || msg.cancel }}
          </button>
          <div class="fs-sheet__title">{{ title }}</div>
          <button
            v-if="hasConfirm"
            type="button"
            class="fs-sheet__action fs-sheet__action--primary"
            @click="confirm"
          >
            {{ confirmText || msg.confirm }}
          </button>
          <span v-else class="fs-sheet__spacer" />
        </div>

        <div v-if="searchable" class="fs-sheet__search-wrap">
          <input
            :value="query"
            type="search"
            class="fs-sheet__search"
            :placeholder="searchPlaceholder || msg.searchPlaceholder"
            @input="onInput"
          />
        </div>

        <div class="fs-sheet__body">
          <slot />
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.fs-sheet-mask {
  position: fixed;
  inset: 0;
  z-index: 1200;
  background: rgba(15, 23, 42, 0.48);
  backdrop-filter: blur(2px);
  display: flex;
  align-items: flex-end;
  justify-content: center;
  animation: fs-fade 0.16s ease-out;
}
.fs-sheet {
  width: 100%;
  max-width: 480px;
  max-height: 76vh;
  background: #ffffff;
  border-radius: 20px 20px 0 0;
  display: flex;
  flex-direction: column;
  padding-bottom: env(safe-area-inset-bottom, 0px);
  box-shadow: 0 -10px 32px rgba(15, 23, 42, 0.16);
  animation: fs-slide-up 0.2s cubic-bezier(0.22, 1, 0.36, 1);
}
.fs-sheet__handle {
  width: 36px;
  height: 4px;
  border-radius: 999px;
  background: #e2e8f0;
  margin: 10px auto 2px;
}
.fs-sheet__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 16px 12px;
  border-bottom: 1px solid #f1f5f9;
}
.fs-sheet__title {
  font-size: 16px;
  font-weight: 600;
  color: #0f172a;
  max-width: 64%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.fs-sheet__action {
  border: 0;
  background: transparent;
  font-size: 15px;
  color: #64748b;
  padding: 4px 6px;
  cursor: pointer;
}
.fs-sheet__action--primary {
  color: #0f52ba;
  font-weight: 600;
}
.fs-sheet__spacer {
  width: 44px;
}
.fs-sheet__search-wrap {
  padding: 10px 16px 6px;
}
.fs-sheet__search {
  width: 100%;
  box-sizing: border-box;
  border: 1px solid #e2e8f0;
  background: #f8fafc;
  border-radius: 10px;
  padding: 9px 12px;
  font-size: 14px;
  color: #0f172a;
  outline: none;
}
.fs-sheet__search:focus {
  border-color: #2563eb;
  background: #ffffff;
}
.fs-sheet__body {
  overflow-y: auto;
  flex: 1;
  -webkit-overflow-scrolling: touch;
}
@keyframes fs-fade {
  from { opacity: 0; }
  to { opacity: 1; }
}
@keyframes fs-slide-up {
  from { transform: translateY(24px); opacity: 0.7; }
  to { transform: translateY(0); opacity: 1; }
}
</style>
