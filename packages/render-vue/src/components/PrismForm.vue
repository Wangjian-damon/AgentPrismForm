<script setup lang="ts">
import {
  computed,
  onUnmounted,
  provide,
  reactive,
  ref,
  shallowRef,
  watch,
} from 'vue'
import { FormCore, type FormSchema, type StorageAdapter } from '@agentprismform/core'
import { createFormRenderState, type ResolvedFormGroup } from '@agentprismform/render'
import {
  FORM_UI_HOST_HANDLERS_KEY,
  MODERN_COLLAPSIBLE_KEY,
  MODERN_CUSTOM_CONTROLS_KEY,
  MODERN_KEYBOARD_POLICY_KEY,
  MODERN_LOCALE_KEY,
  MODERN_READONLY_KEY,
  MODERN_SHELL_SKIN_KEY,
  MODERN_TELEMETRY_KEY,
  MODERN_THEME_OVERRIDE_KEY,
  computeFormProgress,
  getModernShellComponents,
  normalizeModernLocale,
  resolveModernThemeVars,
  type FormTelemetryHandler,
  type FormUiHostHandlers,
  type ModernCustomControlsMap,
  type ModernKeyboardPolicy,
  type ModernLocale,
  type ModernShellSkin,
  type ModernThemeOverride,
} from '@agentprismform/render-ui'
import FormRender from './FormRender.vue'

export interface PrismFormThemeConfig {
  skin?: ModernShellSkin
  override?: ModernThemeOverride | null
  formMode?: 'flat' | 'collapsible' | 'step'
  showProgressBar?: boolean
  readOnly?: boolean
  keyboardPolicy?: ModernKeyboardPolicy
  submitText?: string
  locale?: ModernLocale
}

export interface PrismFormBundle {
  schema: FormSchema
  themeConfig?: PrismFormThemeConfig | null
}

const props = withDefaults(
  defineProps<{
    /** Raw FormSchema (optional if `bundle` is provided) */
    schema?: FormSchema | null
    /** Finalized form.bundle.json ({ schema, themeConfig }) from release-export / scaffold-host */
    bundle?: PrismFormBundle | null
    /** Optional ThemeConfigJson overrides */
    themeConfig?: PrismFormThemeConfig | null
    /** Initial field values passed into FormCore.init() */
    initialValues?: Record<string, any>
    /** Visual skin: 'fin-minimal' | 'clean-outline' | 'bank-card' */
    skin?: ModernShellSkin
    /** Brand color / radius / density / trust bar overrides */
    themeOverride?: ModernThemeOverride | null
    /** Layout interaction mode: 'flat' | 'collapsible' | 'step' */
    formMode?: 'flat' | 'collapsible' | 'step'
    /** Show top progress bar & jump-to-first-missing button */
    showProgressBar?: boolean
    /** Review Mode (read-only + sensitive field masking) */
    readOnly?: boolean
    /** Custom numeric/ID keypad policy: 'auto' | 'custom' | 'system' */
    keyboardPolicy?: ModernKeyboardPolicy
    /** UI language: 'zh-CN' | 'en-US' */
    locale?: ModernLocale
    /** Business handlers (sendVerifyCode / uploadFile / searchSuggest / loadAddressChildren / launchTask) */
    hostHandlers?: FormUiHostHandlers | null
    /** Partial widget override or custom control registry (by item.key / item.type) */
    customControls?: ModernCustomControlsMap
    /** Optional telemetry callback */
    onTelemetry?: FormTelemetryHandler
    /** Optional custom StorageAdapter (defaults to in-memory Map) */
    storageAdapter?: StorageAdapter
    /** Submit button text override */
    submitText?: string
    /** Whether to render the built-in submit button (default true) */
    showSubmit?: boolean
    /** Disable submit button externally while parent is submitting */
    submitting?: boolean
    /** Max container width (default '680px') */
    maxWidth?: string
  }>(),
  {
    schema: null,
    bundle: null,
    themeConfig: null,
    initialValues: undefined,
    skin: undefined,
    themeOverride: undefined,
    formMode: undefined,
    showProgressBar: undefined,
    readOnly: undefined,
    keyboardPolicy: undefined,
    locale: undefined,
    hostHandlers: null,
    customControls: undefined,
    onTelemetry: undefined,
    storageAdapter: undefined,
    submitText: undefined,
    showSubmit: true,
    submitting: false,
    maxWidth: '680px',
  },
)

const emit = defineEmits<{
  (e: 'submit', data: Record<string, any>): void
  (e: 'change', payload: { values: Record<string, any>; fields: Record<string, any> }): void
  (e: 'validate-error', payload: { firstErrorKey: string | null; errors: Record<string, string> }): void
}>()

const resolvedSchema = computed<FormSchema | null>(() => props.schema || props.bundle?.schema || null)
const mergedThemeConfig = computed<PrismFormThemeConfig>(() => ({
  ...(props.bundle?.themeConfig || {}),
  ...(props.themeConfig || {}),
}))

const effectiveSkin = computed<ModernShellSkin>(
  () => props.skin || mergedThemeConfig.value.skin || 'fin-minimal',
)
const effectiveOverride = computed<ModernThemeOverride | null>(
  () => props.themeOverride ?? mergedThemeConfig.value.override ?? null,
)
const effectiveFormMode = computed<'flat' | 'collapsible' | 'step'>(
  () => props.formMode || mergedThemeConfig.value.formMode || 'flat',
)
const effectiveShowProgress = computed<boolean>(() => {
  if (typeof props.showProgressBar === 'boolean') return props.showProgressBar
  if (typeof mergedThemeConfig.value.showProgressBar === 'boolean') {
    return mergedThemeConfig.value.showProgressBar
  }
  return true
})
const effectiveReadOnly = computed<boolean>(() => {
  if (typeof props.readOnly === 'boolean') return props.readOnly
  return Boolean(mergedThemeConfig.value.readOnly)
})
const effectiveKeyboardPolicy = computed<ModernKeyboardPolicy>(
  () => props.keyboardPolicy || mergedThemeConfig.value.keyboardPolicy || 'auto',
)
const effectiveLocale = computed<ModernLocale>(() =>
  normalizeModernLocale(props.locale || mergedThemeConfig.value.locale || 'zh-CN'),
)
const isEn = computed(() => effectiveLocale.value === 'en-US')

const themeVars = computed(() => resolveModernThemeVars(effectiveSkin.value, effectiveOverride.value))
const modernShell = getModernShellComponents()

provide(MODERN_SHELL_SKIN_KEY, effectiveSkin)
provide(MODERN_THEME_OVERRIDE_KEY, effectiveOverride)
provide(
  MODERN_COLLAPSIBLE_KEY,
  computed(() => effectiveFormMode.value === 'collapsible'),
)
provide(MODERN_KEYBOARD_POLICY_KEY, effectiveKeyboardPolicy)
provide(MODERN_READONLY_KEY, effectiveReadOnly)
provide(
  MODERN_TELEMETRY_KEY,
  computed(() => props.onTelemetry || null),
)
provide(MODERN_LOCALE_KEY, effectiveLocale)
provide(
  MODERN_CUSTOM_CONTROLS_KEY,
  computed(() => props.customControls || {}),
)
provide(
  FORM_UI_HOST_HANDLERS_KEY,
  computed(() => props.hostHandlers ?? null),
)

const rootEl = ref<HTMLElement | null>(null)
const coreRef = shallowRef<FormCore | null>(null)
const fields = reactive<Record<string, any>>({})
const groups = ref<ResolvedFormGroup[]>([])
const activeStep = ref(0)
const ready = ref(false)
let activeCleanup: (() => void) | null = null

function createDefaultStorage(): StorageAdapter {
  const mem = new Map<string, any>()
  return {
    get: (k: string) => mem.get(k),
    set: (k: string, v: any) => mem.set(k, v),
    remove: (k: string) => mem.delete(k),
  }
}

function cloneSchema(s: FormSchema): FormSchema {
  return JSON.parse(JSON.stringify(s))
}

function syncFromCore(core: FormCore, schema: FormSchema) {
  const currentKeys = new Set(Object.keys(core.fields))
  for (const existing of Object.keys(fields)) {
    if (!currentKeys.has(existing)) delete fields[existing]
  }
  const snap: Record<string, any> = {}
  for (const k of currentKeys) {
    const copy = { ...core.fields[k] }
    fields[k] = copy
    snap[k] = copy
  }
  groups.value = createFormRenderState(schema, snap, { excludeTaskAndAgreement: false }).groups
}

async function mountCore(schema: FormSchema | null) {
  if (activeCleanup) {
    activeCleanup()
    activeCleanup = null
  }
  ready.value = false
  activeStep.value = 0
  if (!schema) {
    coreRef.value = null
    groups.value = []
    return
  }

  const cloned = cloneSchema(schema)
  const core = new FormCore(cloned, props.storageAdapter || createDefaultStorage())
  coreRef.value = core

  const onAfterChange = () => {
    syncFromCore(core, cloned)
    emit('change', {
      values: core.collectFormData({ skipVerify: true }),
      fields: { ...fields },
    })
  }

  await core.init(props.initialValues ? { ...props.initialValues } : {})
  core.on('afterChange', onAfterChange)
  activeCleanup = () => {
    core.off('afterChange', onAfterChange)
  }
  syncFromCore(core, cloned)
  ready.value = true
}

watch(
  resolvedSchema,
  (next) => {
    void mountCore(next)
  },
  { immediate: true },
)

onUnmounted(() => {
  if (activeCleanup) {
    activeCleanup()
    activeCleanup = null
  }
})

const isStepMode = computed(() => effectiveFormMode.value === 'step' && groups.value.length > 1)
const safeStep = computed(() => Math.min(activeStep.value, Math.max(0, groups.value.length - 1)))
const visibleGroups = computed<ResolvedFormGroup[]>(() =>
  isStepMode.value ? [groups.value[safeStep.value]].filter(Boolean) : groups.value,
)
const progress = computed(() =>
  effectiveShowProgress.value ? computeFormProgress(groups.value as any, fields) : null,
)
const effectiveSubmitText = computed(
  () =>
    props.submitText ||
    mergedThemeConfig.value.submitText ||
    (isEn.value ? 'Submit Form' : '提交表单'),
)

function scrollToField(key: string | null) {
  if (!key || typeof document === 'undefined') return
  if (isStepMode.value) {
    const idx = groups.value.findIndex((g) => (g.items || []).some((it: any) => it.key === key))
    if (idx >= 0) activeStep.value = idx
  }
  const scope = rootEl.value || document
  const el =
    (scope.querySelector(`[data-field-key="${key}"]`) as HTMLElement | null) ||
    (scope.querySelector('[data-has-error="1"], .m-field-error') as HTMLElement | null)
  if (el && typeof el.scrollIntoView === 'function') {
    el.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }
  const focusable = el?.querySelector('input, textarea, select') as HTMLElement | null
  focusable?.focus?.({ preventScroll: true })
}

function collectErrors(core: FormCore): { firstErrorKey: string | null; errors: Record<string, string> } {
  const errors: Record<string, string> = {}
  let firstErrorKey: string | null = null
  for (const g of groups.value) {
    for (const item of g.items || []) {
      const msg = core.fields[item.key]?.errMsg
      if (msg) {
        errors[item.key] = String(msg)
        if (!firstErrorKey) firstErrorKey = item.key
      }
    }
  }
  return { firstErrorKey, errors }
}

function isAgreementValueChecked(v: unknown): boolean {
  return v === true || v === '1' || v === 1 || v === 'true'
}

function formatAgreementRequiredMsg(label: string): string {
  const clean = String(label || '').trim()
  if (isEn.value) {
    if (clean && /^(I have read|I agree|Agree)/i.test(clean)) return `Please accept "${clean}"`
    return `Please read and accept ${clean || 'the agreement'}`
  }
  if (clean && /^(我已|已)?阅读并同意/.test(clean)) return `请先勾选「${clean}」`
  return `请先阅读并同意${clean || '相关协议'}`
}

function validate(): boolean {
  const core = coreRef.value
  const schema = resolvedSchema.value
  if (!core || !schema) return false
  let ok = core.validateAll()
  for (const g of groups.value) {
    for (const item of g.items || []) {
      const f = core.fields[item.key]
      if (!f || f.visible === false) continue
      if (item.type === 'agreement' && !f.errMsg) {
        const req =
          typeof f.required === 'boolean'
            ? f.required
            : item.required === true ||
              (Array.isArray(item.rules) && item.rules.some((r: any) => r.type === 'required'))
        if (req && !isAgreementValueChecked(f.value)) {
          const ruleMsg = Array.isArray(item.rules)
            ? item.rules.find((r: any) => r.type === 'required')?.message
            : ''
          f.errMsg = String(ruleMsg || formatAgreementRequiredMsg(item.label || ''))
          ok = false
        }
      }
    }
  }
  syncFromCore(core, schema)
  if (!ok) {
    const errInfo = collectErrors(core)
    emit('validate-error', errInfo)
    scrollToField(errInfo.firstErrorKey)
  }
  return ok
}

function getValues(): Record<string, any> {
  return coreRef.value ? coreRef.value.collectFormData({ skipVerify: true }) : {}
}

function setValue(key: string, value: any, options?: { skipVerify?: boolean; eventType?: string }) {
  coreRef.value?.setControlData(key, value, options)
}

async function reset(nextInitialValues?: Record<string, any>) {
  const schema = resolvedSchema.value
  if (!schema) return
  if (nextInitialValues !== undefined) {
    const cloned = cloneSchema(schema)
    if (activeCleanup) {
      activeCleanup()
      activeCleanup = null
    }
    const core = new FormCore(cloned, props.storageAdapter || createDefaultStorage())
    coreRef.value = core
    const onAfterChange = () => {
      syncFromCore(core, cloned)
      emit('change', {
        values: core.collectFormData({ skipVerify: true }),
        fields: { ...fields },
      })
    }
    await core.init({ ...nextInitialValues })
    core.on('afterChange', onAfterChange)
    activeCleanup = () => core.off('afterChange', onAfterChange)
    syncFromCore(core, cloned)
    ready.value = true
    return
  }
  await mountCore(schema)
}

function handleSubmitClick() {
  if (props.submitting || effectiveReadOnly.value) return
  if (!validate()) return
  emit('submit', getValues())
}

defineExpose({
  validate,
  getValues,
  setValue,
  reset,
  getCore: () => coreRef.value,
})
</script>

<template>
  <div
    ref="rootEl"
    class="apf-prism-form"
    :data-modern-skin="effectiveSkin"
    :style="{ ...themeVars, maxWidth }"
  >
    <div v-if="resolvedSchema?.title" class="apf-prism-form__header">
      <div class="apf-prism-form__title">{{ resolvedSchema.title }}</div>
      <div v-if="resolvedSchema.description" class="apf-prism-form__desc">
        {{ resolvedSchema.description }}
      </div>
    </div>

    <div
      v-if="ready && progress && progress.total > 0"
      class="apf-prism-form__progress"
      data-testid="prism-form-progress"
    >
      <div class="apf-prism-form__progress-row">
        <span v-if="isEn">
          Progress <strong>{{ progress.percent }}%</strong> (Required {{ progress.requiredFilled }}/{{ progress.requiredTotal }})
        </span>
        <span v-else>
          填写进度 <strong>{{ progress.percent }}%</strong>（必填 {{ progress.requiredFilled }}/{{ progress.requiredTotal }}）
        </span>
        <button
          v-if="progress.firstMissingRequiredKey"
          type="button"
          class="apf-prism-form__jump"
          @click="scrollToField(progress.firstMissingRequiredKey)"
        >
          {{ isEn ? 'Next required ›' : '定位未填 ›' }}
        </button>
      </div>
      <div class="apf-prism-form__bar">
        <div class="apf-prism-form__bar-fill" :style="{ width: `${progress.percent}%` }" />
      </div>
    </div>

    <div v-if="ready && isStepMode" class="apf-prism-form__steps" data-testid="prism-form-steps">
      <button
        v-for="(grp, idx) in groups"
        :key="grp.key || idx"
        type="button"
        class="apf-prism-form__step-pill"
        :class="{ 'is-active': safeStep === idx }"
        @click="activeStep = idx"
      >
        {{ idx + 1 }}. {{ grp.title || (isEn ? `Step ${idx + 1}` : `第${idx + 1}步`) }}
      </button>
    </div>

    <FormRender
      v-if="ready && coreRef"
      :groups="visibleGroups"
      :fields="fields"
      :form-core="coreRef"
      :custom-controls="customControls"
      :host-handlers="hostHandlers"
      v-bind="modernShell"
    >
      <template #footer>
        <div v-if="isStepMode" class="apf-prism-form__step-nav">
          <button
            type="button"
            class="apf-prism-form__step-btn"
            :disabled="safeStep <= 0"
            @click="activeStep = Math.max(0, safeStep - 1)"
          >
            {{ isEn ? 'Previous' : '上一步' }}
          </button>
          <span class="apf-prism-form__step-count">{{ safeStep + 1 }} / {{ groups.length }}</span>
          <button
            type="button"
            class="apf-prism-form__step-btn is-primary"
            :disabled="safeStep >= groups.length - 1"
            @click="activeStep = Math.min(groups.length - 1, safeStep + 1)"
          >
            {{ isEn ? 'Next' : '下一步' }}
          </button>
        </div>

        <slot name="footer" :submit="handleSubmitClick" :validate="validate" :submitting="submitting">
          <div v-if="showSubmit && !effectiveReadOnly" class="apf-prism-form__footer">
            <button
              type="button"
              class="apf-prism-form__submit"
              :disabled="submitting"
              @click="handleSubmitClick"
            >
              {{ submitting ? (isEn ? 'Submitting…' : '提交中…') : effectiveSubmitText }}
            </button>
          </div>
        </slot>
      </template>
    </FormRender>
  </div>
</template>

<style scoped>
.apf-prism-form {
  width: 100%;
  margin: 0 auto;
  background: var(--fs-page-bg, #f5f6fa);
  box-sizing: border-box;
  padding-bottom: 24px;
}
.apf-prism-form :deep(.form-render[data-shell='override']) {
  background: transparent;
  padding-top: 4px;
}
.apf-prism-form__header {
  padding: 16px 16px 4px;
}
.apf-prism-form__title {
  font-size: 18px;
  font-weight: 600;
  line-height: 26px;
  color: var(--fs-text, #0f172a);
}
.apf-prism-form__desc {
  margin-top: 4px;
  font-size: 13px;
  line-height: 20px;
  color: var(--fs-text-sub, #475569);
}
.apf-prism-form__progress {
  padding: 8px 16px 4px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.apf-prism-form__progress-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 12px;
  color: var(--fs-text-sub, #475569);
}
.apf-prism-form__jump {
  border: 0;
  border-radius: 999px;
  padding: 2px 9px;
  font-size: 11px;
  font-weight: 600;
  background: var(--fs-brand-soft, #eef4ff);
  color: var(--fs-brand, #0f52ba);
  cursor: pointer;
}
.apf-prism-form__bar {
  height: 5px;
  border-radius: 999px;
  background: #e2e8f0;
  overflow: hidden;
}
.apf-prism-form__bar-fill {
  height: 100%;
  background: var(--fs-brand, #0f52ba);
  transition: width 0.2s ease;
}
.apf-prism-form__steps {
  display: flex;
  gap: 6px;
  padding: 8px 16px 4px;
  overflow-x: auto;
}
.apf-prism-form__step-pill {
  border: 1px solid #e2e8f0;
  background: #ffffff;
  color: #475569;
  border-radius: 999px;
  padding: 4px 10px;
  font-size: 12px;
  white-space: nowrap;
  cursor: pointer;
}
.apf-prism-form__step-pill.is-active {
  border-color: var(--fs-brand, #0f52ba);
  background: var(--fs-brand, #0f52ba);
  color: #ffffff;
  font-weight: 600;
}
.apf-prism-form__step-nav {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 4px 16px 10px;
}
.apf-prism-form__step-btn {
  border: 1px solid #cbd5e1;
  background: #ffffff;
  color: #334155;
  border-radius: 8px;
  padding: 6px 14px;
  font-size: 12px;
  cursor: pointer;
}
.apf-prism-form__step-btn.is-primary {
  border-color: var(--fs-brand, #0f52ba);
  background: var(--fs-brand, #0f52ba);
  color: #ffffff;
  font-weight: 600;
}
.apf-prism-form__step-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
.apf-prism-form__step-count {
  font-size: 12px;
  color: #64748b;
}
.apf-prism-form__footer {
  padding: 12px 16px 0;
}
.apf-prism-form__submit {
  width: 100%;
  height: 44px;
  border: 0;
  border-radius: 10px;
  background: var(--fs-brand, #0f52ba);
  color: #ffffff;
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
}
.apf-prism-form__submit:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}
</style>
