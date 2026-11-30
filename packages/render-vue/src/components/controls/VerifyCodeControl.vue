<script setup lang="ts">
import { computed, inject, onBeforeUnmount, ref, unref, watch } from 'vue'
import type { FormItem } from '@agentprismform/core'
import {
  FORM_UI_HOST_HANDLERS_KEY,
  type FormUiHostHandlers,
} from '@agentprismform/render-ui'

const props = defineProps<{ item: FormItem; field: any; formCore: any }>()
const emit = defineEmits(['change'])

const hostHandlersInjected = inject<
  FormUiHostHandlers | null | { value: FormUiHostHandlers | null }
>(FORM_UI_HOST_HANDLERS_KEY, null)

const localValue = ref(String(props.field?.value || ''))
const remain = ref(0)
const sending = ref(false)
const hostError = ref('')
let timer: ReturnType<typeof setInterval> | null = null

watch(
  () => props.field?.value,
  (v) => {
    localValue.value = v == null ? '' : String(v)
  },
)

const countTime = computed(() => Number(props.item.props?.countTime) || 60)
const verifyText = computed(
  () => props.item.props?.verifyText || props.item.props?.reVerifyText || '获取验证码',
)
const counting = computed(() => remain.value > 0)
const btnLabel = computed(() => {
  if (remain.value > 0) return `${remain.value}s`
  if (sending.value) return '发送中'
  return verifyText.value
})

function onInput(e: Event) {
  localValue.value = (e.target as HTMLInputElement).value
}

function onBlur() {
  const val = localValue.value.trim()
  localValue.value = val
  emit('change', { value: val, eventType: 'inputBlur' })
}

function clearTimer() {
  if (timer) {
    clearInterval(timer)
    timer = null
  }
}

function startCountdownOnly() {
  remain.value = countTime.value
  clearTimer()
  timer = setInterval(() => {
    remain.value -= 1
    if (remain.value <= 0) clearTimer()
  }, 1000)
}

async function onSend() {
  if (counting.value || sending.value || props.field?.disabled) return
  hostError.value = ''
  sending.value = true
  try {
    const host = unref(hostHandlersInjected)
    if (host?.sendVerifyCode) {
      const mobileKey =
        (props.item.props as any)?.mobileKey || (props.item.props as any)?.bindMobileKey
      const mobile =
        mobileKey && props.formCore?.fields?.[mobileKey]?.value != null
          ? String(props.formCore.fields[mobileKey].value)
          : undefined
      await host.sendVerifyCode({ item: props.item, mobile })
    }
    // 未注入宿主：只倒计时，不伪造成功发码
    startCountdownOnly()
  } catch (e: any) {
    hostError.value = e?.message || '发送失败'
  } finally {
    sending.value = false
  }
}

onBeforeUnmount(clearTimer)
</script>

<template>
  <div class="ctrl-verify-wrap">
    <div class="ctrl-verify">
      <input
        class="ctrl-verify-input"
        type="text"
        inputmode="numeric"
        :value="localValue"
        :placeholder="item.placeholder || '请输入验证码'"
        :disabled="field?.disabled"
        :maxlength="item.props?.maxlength || 6"
        @input="onInput"
        @blur="onBlur"
      />
      <button
        type="button"
        class="ctrl-verify-btn"
        :disabled="field?.disabled || counting || sending"
        @click="onSend"
      >
        {{ btnLabel }}
      </button>
    </div>
    <div v-if="hostError" class="ctrl-verify-error">{{ hostError }}</div>
  </div>
</template>

<style scoped>
.ctrl-verify-wrap { width: 100%; }
.ctrl-verify { display: flex; align-items: center; gap: 8px; width: 100%; }
.ctrl-verify-input {
  flex: 1; min-width: 0; border: none; outline: none; background: transparent;
  font-size: 13px; color: #333; line-height: 20px;
}
.ctrl-verify-input::placeholder { color: #bfbfbf; }
.ctrl-verify-input:disabled { color: #999; }
.ctrl-verify-btn {
  flex-shrink: 0; border: none; background: transparent; color: #1989fa;
  font-size: 13px; line-height: 20px; cursor: pointer; padding: 0;
}
.ctrl-verify-btn:disabled { color: #bfbfbf; cursor: not-allowed; }
.ctrl-verify-error { font-size: 11px; color: #e74c3c; margin-top: 4px; }
</style>
