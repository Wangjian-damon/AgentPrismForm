<script setup lang="ts">
/**
 * 零依赖自研金融数字软键盘（idcard 含 X / digit 含小数点 / number 纯数字）。
 * 用于：
 * 1) 移动 H5 身份证输入（弥补 HTML5 原生缺少带 X 九宫格键盘的短板）；
 * 2) PC 展示站软键盘体验模式，让桌面端可直观体验不同键盘类型与实时格式化。
 */
import { computed, inject, unref } from 'vue'
import { getKeyboardMeta, type ModernKeyboardKind } from '../../contracts/input-experience'
import { MODERN_LOCALE_KEY, getModernMessages, normalizeModernLocale } from './skins'

const props = withDefaults(
  defineProps<{
    visible: boolean
    kind: ModernKeyboardKind
    label?: string
    displayValue?: string
    maxlength?: number
  }>(),
  {
    label: '',
    displayValue: '',
    maxlength: undefined,
  },
)

const emit = defineEmits<{
  (e: 'update:visible', v: boolean): void
  (e: 'key', ch: string): void
  (e: 'backspace'): void
  (e: 'clear'): void
  (e: 'done'): void
  (e: 'switch-native'): void
}>()

const injectedLocale = inject(MODERN_LOCALE_KEY, 'zh-CN')
const locale = computed(() => normalizeModernLocale(unref(injectedLocale)))
const msg = computed(() => getModernMessages(locale.value))
const meta = computed(() => getKeyboardMeta(props.kind, locale.value))

const keys = computed(() => [
  '1',
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
  meta.value.extraKey || '__clear__',
  '0',
  '__del__',
])

function onPress(k: string) {
  if (k === '__del__') {
    emit('backspace')
  } else if (k === '__clear__') {
    emit('clear')
  } else {
    emit('key', k)
  }
}

function onDone() {
  emit('done')
  emit('update:visible', false)
}
</script>

<template>
  <Teleport to="body">
    <Transition name="fs-kb-slide">
      <div
        v-if="visible"
        class="fs-kb-wrap"
        data-testid="modern-number-keyboard"
        :data-keyboard-kind="kind"
      >
        <div class="fs-kb-backdrop" @click="onDone" />
        <div class="fs-kb-panel" role="dialog" :aria-label="meta.title">
          <div class="fs-kb-head">
            <div class="fs-kb-head__left">
              <span class="fs-kb-shield">🛡</span>
              <span class="fs-kb-title">{{ meta.title }}</span>
              <span v-if="label" class="fs-kb-field">· {{ label }}</span>
            </div>
            <div class="fs-kb-head__right">
              <button
                type="button"
                class="fs-kb-native"
                data-testid="modern-kb-switch-native"
                @click="emit('switch-native')"
              >
                {{ msg.systemKeyboard }}
              </button>
              <button type="button" class="fs-kb-done" @click="onDone">{{ msg.done }}</button>
            </div>
          </div>

          <div class="fs-kb-preview">
            <span class="fs-kb-preview__val" :class="{ 'is-empty': !displayValue }">
              {{ displayValue || msg.keyboardTapHint }}
            </span>
            <span v-if="maxlength" class="fs-kb-preview__len">
              {{ displayValue.replace(/\s+/g, '').length }}/{{ maxlength }}
            </span>
          </div>

          <div class="fs-kb-grid">
            <button
              v-for="k in keys"
              :key="k"
              type="button"
              class="fs-kb-key"
              :class="{
                'is-fn': k === '__del__' || k === '__clear__' || k === 'X' || k === '.',
              }"
              :data-kb-key="k"
              @mousedown.prevent
              @click="onPress(k)"
            >
              <template v-if="k === '__del__'">⌫</template>
              <template v-else-if="k === '__clear__'">{{ msg.clear }}</template>
              <template v-else>{{ k }}</template>
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.fs-kb-wrap {
  position: fixed;
  inset: 0;
  z-index: 2600;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  pointer-events: auto;
}
.fs-kb-backdrop {
  flex: 1;
  background: rgba(15, 23, 42, 0.16);
}
.fs-kb-panel {
  width: 100%;
  max-width: 440px;
  margin: 0 auto;
  background: #ebedf0;
  border-radius: 16px 16px 0 0;
  box-shadow: 0 -8px 28px rgba(15, 23, 42, 0.16);
  padding-bottom: calc(10px + env(safe-area-inset-bottom, 0px));
  font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Text', 'PingFang SC', sans-serif;
  user-select: none;
}
.fs-kb-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 14px 8px;
  background: #ffffff;
  border-radius: 16px 16px 0 0;
  border-bottom: 1px solid #e5e7eb;
}
.fs-kb-head__left {
  display: flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
  font-size: 12px;
  color: #475569;
}
.fs-kb-shield {
  font-size: 13px;
}
.fs-kb-title {
  font-weight: 600;
  color: #0f172a;
}
.fs-kb-field {
  color: #64748b;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.fs-kb-head__right {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}
.fs-kb-native {
  border: 1px solid #cbd5e1;
  background: #f8fafc;
  color: #475569;
  border-radius: 6px;
  font-size: 11.5px;
  font-weight: 500;
  cursor: pointer;
  padding: 3px 8px;
}
.fs-kb-done {
  border: 0;
  background: transparent;
  color: #0f52ba;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  padding: 2px 6px;
}
.fs-kb-preview {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 14px;
  background: #f8fafc;
  border-bottom: 1px solid #e2e8f0;
}
.fs-kb-preview__val {
  font-size: 17px;
  font-weight: 600;
  letter-spacing: 0.04em;
  color: #0f172a;
  font-variant-numeric: tabular-nums;
}
.fs-kb-preview__val.is-empty {
  font-size: 13px;
  font-weight: 400;
  color: #94a3b8;
  letter-spacing: 0;
}
.fs-kb-preview__len {
  font-size: 11px;
  color: #94a3b8;
}
.fs-kb-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 6px;
  padding: 8px;
}
.fs-kb-key {
  height: 48px;
  border: 0;
  border-radius: 9px;
  background: #ffffff;
  color: #0f172a;
  font-size: 21px;
  font-weight: 500;
  box-shadow: 0 1px 0 rgba(15, 23, 42, 0.14);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background-color 0.08s ease, transform 0.06s ease;
}
.fs-kb-key:active {
  background: #dbeafe;
  transform: scale(0.98);
}
.fs-kb-key.is-fn {
  background: #e2e8f0;
  font-size: 16px;
  font-weight: 600;
  color: #334155;
}
.fs-kb-slide-enter-active,
.fs-kb-slide-leave-active {
  transition: opacity 0.18s ease;
}
.fs-kb-slide-enter-active .fs-kb-panel,
.fs-kb-slide-leave-active .fs-kb-panel {
  transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1);
}
.fs-kb-slide-enter-from,
.fs-kb-slide-leave-to {
  opacity: 0;
}
.fs-kb-slide-enter-from .fs-kb-panel,
.fs-kb-slide-leave-to .fs-kb-panel {
  transform: translateY(100%);
}
</style>
