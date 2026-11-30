<script setup lang="ts">
import { onMounted, onUnmounted, provide, reactive, ref } from 'vue'
import { FormCore, type FormSchema } from '@agentprismform/core'
import { createFormRenderState, type ResolvedFormGroup } from '@agentprismform/render'
import { FormRender } from '@agentprismform/render-vue'
import {
  FORM_UI_HOST_HANDLERS_KEY,
  MODERN_KEYBOARD_POLICY_KEY,
  MODERN_LOCALE_KEY,
  MODERN_SHELL_SKIN_KEY,
  MODERN_THEME_OVERRIDE_KEY,
  getModernShellComponents,
  resolveModernThemeVars,
  type FormUiHostHandlers,
  type ModernLocale,
  type ModernShellSkin,
} from '@agentprismform/render-ui'
// Replace with your exported form.bundle.json or fetch('/api/forms/onboarding/bundle')
import releaseBundle from '../../packages/templates/schemas/event-registration.en.schema.json'

const schema = releaseBundle as unknown as FormSchema
const skin = ref<ModernShellSkin>('fin-minimal')
const locale = ref<ModernLocale>('en-US') // switch between 'en-US' and 'zh-CN'
const themeVars = resolveModernThemeVars(skin.value, { brandColor: '#0F52BA' })
const modernShell = getModernShellComponents()

const fields = reactive<Record<string, any>>({})
const groups = ref<ResolvedFormGroup[]>([])
const submitting = ref(false)
let core: FormCore | null = null

// 1) Wire your real business endpoints here (zero vendor lock-in)
const hostHandlers: FormUiHostHandlers = {
  async sendVerifyCode({ item }) {
    const mobile = core?.fields[(item.props as any)?.mobileKey || 'mobile']?.value
    await fetch('/api/sms/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mobile }),
    })
  },
  async uploadFile(file) {
    const body = new FormData()
    if (file.raw instanceof File) body.append('file', file.raw)
    const res = await fetch('/api/files/upload', { method: 'POST', body })
    return res.json() // expected: { url, name }
  },
  async searchSuggest(query) {
    const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`)
    return res.json() // expected: Array<{ code, name }>
  },
  async launchTask(ctx) {
    if (ctx.taskType === 'signature') return { useBuiltInSignaturePad: true } as any
    // Redirect or open your native bridge / map picker for other task types
    return { code: `${ctx.taskType}_ok`, name: 'Completed' }
  },
}

provide(FORM_UI_HOST_HANDLERS_KEY, hostHandlers)
provide(MODERN_SHELL_SKIN_KEY, skin)
provide(MODERN_THEME_OVERRIDE_KEY, { brandColor: '#0F52BA' })
provide(MODERN_KEYBOARD_POLICY_KEY, 'auto')
provide(MODERN_LOCALE_KEY, locale)

function syncState() {
  if (!core) return
  for (const k of Object.keys(fields)) delete fields[k]
  for (const k of Object.keys(core.fields)) fields[k] = { ...core.fields[k] }
  groups.value = createFormRenderState(schema, { ...fields }, { excludeTaskAndAgreement: false }).groups
}

async function onSubmit() {
  if (!core || submitting.value) return
  if (!core.validateAll()) {
    syncState()
    const firstErr = document.querySelector('[data-has-error="1"]') as HTMLElement | null
    firstErr?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    return
  }
  submitting.value = true
  try {
    const payload = core.collectFormData({ skipVerify: true })
    await fetch(schema.submitApi || '/api/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': `sub_${Date.now()}` },
      body: JSON.stringify({ storageKey: schema.storageKey, data: payload }),
    })
  } finally {
    submitting.value = false
  }
}

onMounted(async () => {
  const mem = new Map<string, any>()
  core = new FormCore(structuredClone(schema), {
    get: (k) => mem.get(k),
    set: (k, v) => mem.set(k, v),
    remove: (k) => mem.delete(k),
  })
  await core.init({})
  core.on('afterChange', syncState)
  syncState()
})

onUnmounted(() => {
  core?.off('afterChange', syncState)
})
</script>

<template>
  <div :style="themeVars" style="max-width: 480px; margin: 0 auto; padding-bottom: 72px;">
    <FormRender v-if="core" :groups="groups" :fields="fields" :formCore="core" :host-handlers="hostHandlers" v-bind="modernShell" />
    <button type="button" :disabled="submitting" style="width: 100%; height: 44px;" @click="onSubmit">
      {{ submitting ? (locale === 'en-US' ? 'Submitting…' : '提交中…') : (locale === 'en-US' ? 'Submit Form' : '提交表单') }}
    </button>
  </div>
</template>
