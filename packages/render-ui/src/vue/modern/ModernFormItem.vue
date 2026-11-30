<script setup lang="ts">
/**
 * 零外部 UI 库依赖的全新自研表单项渲染壳（FormCore 唯一状态与校验源）。
 * 通过 data-modern-skin 自动适配 A(金融极简) / B(极简线框) / C(国民银行) 三套皮肤。
 */
import { computed, inject, onBeforeUnmount, ref, unref, watch } from 'vue'
import type { FormCore, FormItem } from '@agentprismform/core'
import { resolveLabControl } from '../../resolve/resolve-control'
import { FORM_UI_HOST_HANDLERS_KEY, type FormUiHostHandlers } from '../../contracts/host-handlers'
import {
  FORM_LAYOUT_DEFAULTS,
  FORM_UI_LAYOUT_KEY,
  resolveLabelWidth,
  resolveTdLabelAlign,
  type FormUiLayoutTheme,
} from '../../contracts/form-layout'
import {
  mapFreeTextToSearchValue,
  mapSearchPickToValue,
  normalizeSearchResults,
  resolveAllowFreeText,
  type SearchResultOption,
} from '../../contracts/search-config'
import { resolveAddressFetcher } from '../../contracts/address-linkage'
import { resolveUploadMaxCount } from '../../contracts/upload-config'
import {
  resolveVerifyCountTime,
  resolveVerifyMaxlength,
  resolveVerifyText,
} from '../../contracts/verify-config'
import {
  resolveTaskMeta,
  isTaskValueCompleted,
  formatTaskStatusText,
} from '../../contracts/task-routing'
import { resolveDateGranularity } from '../../contracts/date-config'
import {
  resolveAgreementConfig,
  isAgreementChecked,
  type AgreementDocItem,
} from '../../contracts/agreement-config'
import { SAMPLE_AREA_OPTIONS, SAMPLE_COMPANY_NAMES } from '../tdesign/sampleData'
import ModernBottomSheet from './ModernBottomSheet.vue'
import ModernNumberKeyboard from './ModernNumberKeyboard.vue'
import ModernSignaturePad from './ModernSignaturePad.vue'
import {
  MODERN_CUSTOM_CONTROLS_KEY,
  MODERN_KEYBOARD_POLICY_KEY,
  MODERN_LOCALE_KEY,
  MODERN_READONLY_KEY,
  MODERN_SHELL_SKIN_KEY,
  MODERN_SKINS,
  MODERN_TELEMETRY_KEY,
  formatFintechNumberPreview,
  formatInputDisplayValue,
  getKeyboardMeta,
  getModernMessages,
  isSensitiveField,
  maskSensitiveValue,
  normalizeModernLocale,
  resolveCustomControl,
  resolveModernKeyboardKind,
  runFieldAlgorithmCheck,
  sanitizeByKeyboardKind,
  shouldUseCustomKeyboard,
  stripDisplayFormatting,
  validateCnMobile,
  validateListSubItems,
  validateUploadFile,
  type FormTelemetryHandler,
  type ModernKeyboardPolicy,
  type ModernShellSkin,
} from './skins'

const props = defineProps<{
  item: FormItem
  field: any
  formCore: FormCore
}>()

const layoutTheme = inject(FORM_UI_LAYOUT_KEY, undefined)
const hostHandlersRef = inject(FORM_UI_HOST_HANDLERS_KEY, undefined)
const injectedSkin = inject(MODERN_SHELL_SKIN_KEY, 'fin-minimal')
const injectedKeyboardPolicy = inject(MODERN_KEYBOARD_POLICY_KEY, 'auto')
const injectedReadonly = inject(MODERN_READONLY_KEY, false)
const injectedTelemetry = inject(MODERN_TELEMETRY_KEY, null)
const injectedLocale = inject(MODERN_LOCALE_KEY, 'zh-CN')
const injectedModernCustomControls = inject(MODERN_CUSTOM_CONTROLS_KEY, null)
const injectedLegacyCustomControls = inject<Record<string, any> | undefined>('customControls', undefined)

const locale = computed(() => normalizeModernLocale(unref(injectedLocale)))
const msg = computed(() => getModernMessages(locale.value))
const customControlComp = computed(() => {
  const legacy = unref(injectedLegacyCustomControls) || {}
  const modern = unref(injectedModernCustomControls) || {}
  return resolveCustomControl({ ...legacy, ...modern }, props.item as any)
})
function onCustomControlChange(val: any, eventType?: string) {
  localGuardError.value = ''
  const recheckNow = status.value === 'error'
  commit(val, eventType, eventType ? undefined : { skipVerify: !recheckNow })
}
function onCustomControlBlur(val?: any) {
  const next = val !== undefined ? val : props.field?.value
  commit(next, 'inputBlur')
}

const skinId = computed<ModernShellSkin>(() => {
  const raw = unref(injectedSkin) as ModernShellSkin | undefined
  return raw && MODERN_SKINS[raw] ? raw : 'fin-minimal'
})
const keyboardPolicy = computed<ModernKeyboardPolicy>(
  () => (unref(injectedKeyboardPolicy) as ModernKeyboardPolicy) || 'auto',
)
const isReadonlyMode = computed(() => Boolean(unref(injectedReadonly)))
const telemetryHandler = computed<FormTelemetryHandler | null>(() => {
  const fn = unref(injectedTelemetry)
  return typeof fn === 'function' ? fn : null
})
let focusStartedAt = 0
function emitTelemetry(
  type: 'field_focus' | 'field_blur' | 'field_change' | 'field_error',
  extra?: { durationMs?: number; errorMessage?: string },
) {
  telemetryHandler.value?.({
    type,
    timestamp: Date.now(),
    fieldKey: props.item.key,
    fieldType: props.item.type,
    ...extra,
  })
}
const sensitiveField = computed(() => isSensitiveField(props.item as any))
const revealSensitive = ref(false)
const hostHandlers = computed<FormUiHostHandlers | null>(() =>
  hostHandlersRef ? (unref(hostHandlersRef) as FormUiHostHandlers | null) : null,
)
const theme = computed(
  () => (layoutTheme ? unref(layoutTheme) : FORM_LAYOUT_DEFAULTS) as FormUiLayoutTheme,
)

const resolved = computed(() => resolveLabControl(props.item.type))
const taskMeta = computed(() => resolveTaskMeta(props.item as any))
const p = computed<Record<string, any>>(() => props.item.props || {})
const isDisabled = computed(() => Boolean(props.field?.disabled || props.item.disabled))
const isRequired = computed(() => {
  if (typeof props.field?.required === 'boolean') return props.field.required
  return (
    props.item.required === true ||
    props.item.rules?.some((r: any) => r.type === 'required')
  )
})

const labelAlign = computed(() =>
  resolveTdLabelAlign((props.item as any).labelPosition, theme.value),
)
const isTopLayout = computed(() => {
  if (
    props.item.type === 'textarea' ||
    props.item.type === 'imageUpload' ||
    props.item.type === 'fileUpload' ||
    props.item.type === 'agreement' ||
    props.item.type === 'list' ||
    props.item.type === 'radioGroup' ||
    props.item.type === 'checkboxGroup' ||
    props.item.type === 'dateRange'
  ) {
    return true
  }
  return labelAlign.value === 'top'
})
const labelWidthCss = computed(() =>
  resolveLabelWidth((props.item as any).labelWidth, theme.value),
)

const localGuardError = ref('')
const focused = ref(false)
const hadErrorOnFocus = ref(false)
const customKbVisible = ref(false)

const algoError = computed(() => {
  if (props.field?.errMsg || localGuardError.value) return ''
  // 首次输入（未报错态且自定义键盘正展开）不提前打断，失焦后再报；若原本已报错则即时复检早消错
  if (focused.value && customKbVisible.value && !hadErrorOnFocus.value) return ''
  const res = runFieldAlgorithmCheck(props.item as any, props.field?.value, locale.value)
  return res.valid ? '' : res.reason || ''
})

const status = computed<'error' | 'warning' | 'default'>(() => {
  if (props.field?.errMsg || localGuardError.value || algoError.value) return 'error'
  if (props.field?.warningMsg) return 'warning'
  return 'default'
})

function isCorpusMetaHelp(help?: string) {
  if (!help) return false
  return /共用业务|高频独立|fieldKey=|语料|绑定\s*\d+\s*个字段/.test(help)
}
const userHelp = computed(() => {
  const h = String((props.item as any).help || '').trim()
  if (!h || isCorpusMetaHelp(h)) return ''
  return h
})
const feedbackMsg = computed(() => {
  const raw = props.field?.errMsg || localGuardError.value || algoError.value || props.field?.warningMsg || ''
  if (locale.value === 'en-US' && raw === '字段不能为空') return 'This field is required'
  return raw
})

const localText = ref('')
watch(
  () => props.field?.value,
  (v) => {
    if (v && typeof v === 'object' && 'name' in v) localText.value = String((v as any).name ?? '')
    else localText.value = v == null ? '' : String(v)
  },
  { immediate: true },
)

function commit(
  val: any,
  eventType?: string,
  opts?: { skipVerify?: boolean; skipRelation?: boolean },
) {
  props.formCore.setControlData(props.item.key, val, {
    eventType,
    ...(opts?.skipVerify ? { skipVerify: true } : {}),
    ...(opts?.skipRelation ? { skipRelation: true } : {}),
  })
  emitTelemetry('field_change')
}

watch(
  () => props.field?.errMsg,
  (err, prev) => {
    if (err && err !== prev) {
      emitTelemetry('field_error', { errorMessage: String(err) })
    }
  },
)

// ─── Input / Keyboard / Display Formatting / Fintech Amount Preview ──
const keyboardKind = computed(() => resolveModernKeyboardKind(props.item as any))
const keyboardMeta = computed(() => getKeyboardMeta(keyboardKind.value, locale.value))
const forceNativeKb = ref(false)
const inputElRef = ref<HTMLInputElement | null>(null)
const policyAllowsCustomKb = computed(
  () =>
    !isDisabled.value &&
    !isReadonlyMode.value &&
    shouldUseCustomKeyboard(keyboardKind.value, keyboardPolicy.value),
)
const useCustomKeyboard = computed(
  () => policyAllowsCustomKb.value && !forceNativeKb.value,
)

function onSwitchToNativeKb() {
  customKbVisible.value = false
  forceNativeKb.value = true
  setTimeout(() => {
    inputElRef.value?.focus()
  }, 30)
}

function onSwitchToCustomKb() {
  forceNativeKb.value = false
  focused.value = true
  customKbVisible.value = true
}

const inputType = computed(() => {
  const kb = String(p.value.keyboardType || '').toLowerCase()
  if (kb === 'number' || kb === 'digit') return 'text'
  if (props.item.type === 'phone') return 'tel'
  return 'text'
})
const inputMode = computed(() => {
  if (useCustomKeyboard.value) return 'none'
  const kb = String(p.value.keyboardType || '').toLowerCase()
  if (kb === 'digit') return 'decimal'
  if (kb === 'number') return 'numeric'
  if (props.item.type === 'number') return 'decimal'
  if (props.item.type === 'phone' || props.item.type === 'bankCard') return 'numeric'
  return 'text'
})
const maxlength = computed(() =>
  typeof p.value.maxlength === 'number' ? p.value.maxlength : undefined,
)
const decimalPlaces = computed(() =>
  typeof p.value.decimalPlaces === 'number' ? p.value.decimalPlaces : 2,
)
const clearable = computed(() => p.value.clearable !== false)
const fintechPreview = computed(() =>
  formatFintechNumberPreview(localText.value, props.item.label),
)

const displayInputText = computed(() => {
  if (focused.value && !useCustomKeyboard.value) return localText.value
  return formatInputDisplayValue(localText.value, props.item as any)
})

function onInputFocus() {
  hadErrorOnFocus.value = status.value === 'error'
  focused.value = true
  focusStartedAt = Date.now()
  emitTelemetry('field_focus')
  if (useCustomKeyboard.value) {
    customKbVisible.value = true
  }
}

function onInputTap() {
  if (useCustomKeyboard.value) {
    if (!focused.value) {
      hadErrorOnFocus.value = status.value === 'error'
    }
    focused.value = true
    if (!focusStartedAt) {
      focusStartedAt = Date.now()
      emitTelemetry('field_focus')
    }
    customKbVisible.value = true
  }
}

function onInputInput(e: Event) {
  const el = e.target as HTMLInputElement | HTMLTextAreaElement
  if (props.item.type === 'textarea') {
    localText.value = el.value
    if (status.value === 'error' || hadErrorOnFocus.value) {
      localGuardError.value = ''
      commit(el.value, undefined, { skipRelation: true })
    }
    return
  }
  const stripped = stripDisplayFormatting(el.value, keyboardKind.value)
  const cleaned = sanitizeByKeyboardKind(stripped, keyboardKind.value, {
    maxlength: maxlength.value,
    decimalPlaces: decimalPlaces.value,
  })
  localText.value = cleaned
  if (el.value !== cleaned) {
    el.value = cleaned
  }
  // 晚报错、早消错：若该字段之前已处于报错态，修改过程中即时复检以便合法后立刻消红
  if (status.value === 'error' || hadErrorOnFocus.value) {
    localGuardError.value = ''
    commit(cleaned, undefined, { skipRelation: true })
  }
}
function onInputBlur() {
  if (customKbVisible.value) return
  focused.value = false
  hadErrorOnFocus.value = false
  localGuardError.value = ''
  if (focusStartedAt) {
    emitTelemetry('field_blur', { durationMs: Date.now() - focusStartedAt })
    focusStartedAt = 0
  }
  commit((localText.value || '').trim(), 'inputBlur')
}
function onClearInput() {
  localText.value = ''
  localGuardError.value = ''
  commit('', 'inputBlur')
}

function onKbKey(ch: string) {
  const next = sanitizeByKeyboardKind(`${localText.value}${ch}`, keyboardKind.value, {
    maxlength: maxlength.value,
    decimalPlaces: decimalPlaces.value,
  })
  localText.value = next
  localGuardError.value = ''
  // 首次输入时不提前报红（skipVerify: true）；仅在修改已有错误时即时复检消红
  const recheckNow = status.value === 'error' || hadErrorOnFocus.value
  commit(next, undefined, { skipVerify: !recheckNow, skipRelation: true })
}
function onKbBackspace() {
  const next = localText.value.slice(0, -1)
  localText.value = next
  localGuardError.value = ''
  const recheckNow = status.value === 'error' || hadErrorOnFocus.value
  commit(next, undefined, { skipVerify: !recheckNow, skipRelation: true })
}
function onKbClear() {
  localText.value = ''
  localGuardError.value = ''
  const recheckNow = status.value === 'error' || hadErrorOnFocus.value
  commit('', undefined, { skipVerify: !recheckNow, skipRelation: true })
}
function onKbDone() {
  customKbVisible.value = false
  focused.value = false
  hadErrorOnFocus.value = false
  if (focusStartedAt) {
    emitTelemetry('field_blur', { durationMs: Date.now() - focusStartedAt })
    focusStartedAt = 0
  }
  commit((localText.value || '').trim(), 'inputBlur')
}

// ─── Task / Signature (Built-in Canvas Signature Pad) ────────────
const taskCompleted = computed(() => isTaskValueCompleted(props.field))
const taskStatusText = computed(() =>
  taskMeta.value ? formatTaskStatusText(taskMeta.value, props.field, locale.value) : msg.value.taskGoDefault,
)
const signaturePadVisible = ref(false)
const signatureThumbUrl = computed(() => {
  const v = props.field?.value
  return v && typeof v === 'object' && typeof (v as any).signatureDataUrl === 'string'
    ? String((v as any).signatureDataUrl)
    : ''
})

function onConfirmSignature(dataUrl: string) {
  commit(
    {
      code: 'signed',
      name: msg.value.signatureDoneName,
      signatureDataUrl: dataUrl,
    },
    'pickChange',
  )
}

async function onLaunchTask() {
  if (isDisabled.value || isReadonlyMode.value || !taskMeta.value) return
  const handler = hostHandlers.value?.launchTask
  if (typeof handler === 'function') {
    try {
      const res: any = await handler({
        key: props.item.key,
        taskType: taskMeta.value.taskType,
        taskCategory: taskMeta.value.taskCategory,
        item: props.item,
        field: props.field,
      })
      if (res && typeof res === 'object' && res.useBuiltInSignaturePad) {
        signaturePadVisible.value = true
        return
      }
      if (res !== undefined) commit(res, 'pickChange')
    } catch {
      /* ignore cancel */
    }
    return
  }
  if (taskMeta.value.taskType === 'signature') {
    signaturePadVisible.value = true
  }
}

// ─── Select (Single / Multi / Dynamic Options) ──────────────────
const dynamicSelectOptions = ref<Array<{ code: string | number; name: string }>>([])
const selectLoading = ref(false)
const selectSheetVisible = ref(false)
const selectSearchQuery = ref('')
const multiDraft = ref<string[]>([])

const isMultiSelect = computed(
  () => p.value.isSingle === false || p.value.multiple === true,
)

const resolvedSelectOptions = computed(() => {
  const fromField = props.field?.options
  if (Array.isArray(fromField) && fromField.length) return fromField
  const fromInit = props.item.initOptions
  if (Array.isArray(fromInit) && fromInit.length) return fromInit
  return dynamicSelectOptions.value
})

const filteredSelectOptions = computed(() => {
  const q = selectSearchQuery.value.trim().toLowerCase()
  if (!q) return resolvedSelectOptions.value
  return resolvedSelectOptions.value.filter(
    (o: any) =>
      String(o.name || '').toLowerCase().includes(q) ||
      String(o.code || '').toLowerCase().includes(q),
  )
})

const selectDisplay = computed(() => {
  const v = props.field?.value
  if (Array.isArray(v)) {
    return v
      .map((x: any) => {
        if (x && typeof x === 'object') return x.name || x.code
        const hit = resolvedSelectOptions.value.find((o: any) => String(o.code) === String(x))
        return hit ? hit.name : x
      })
      .filter(Boolean)
      .join(locale.value === 'en-US' ? ', ' : '、')
  }
  if (v && typeof v === 'object' && 'name' in v) return String((v as any).name || '')
  if (v != null && v !== '') {
    const hit = resolvedSelectOptions.value.find((o: any) => String(o.code) === String(v))
    return hit ? String(hit.name) : String(v)
  }
  return ''
})

async function openSelectSheet() {
  if (isDisabled.value) return
  if (!resolvedSelectOptions.value.length && typeof hostHandlers.value?.loadSelectOptions === 'function') {
    selectLoading.value = true
    try {
      const loaded = await hostHandlers.value.loadSelectOptions({
        key: props.item.key,
        item: props.item,
        formCore: props.formCore,
      })
      if (Array.isArray(loaded)) dynamicSelectOptions.value = loaded
    } finally {
      selectLoading.value = false
    }
  }
  if (isMultiSelect.value) {
    const v = props.field?.value
    multiDraft.value = Array.isArray(v)
      ? v.map((x: any) => String(x && typeof x === 'object' ? x.code : x)).filter(Boolean)
      : []
  }
  selectSheetVisible.value = true
}

function isOptionActive(code: string | number): boolean {
  if (isMultiSelect.value) return multiDraft.value.includes(String(code))
  const v = props.field?.value
  const cur = v && typeof v === 'object' ? v.code : v
  return cur != null && String(cur) === String(code)
}

function onTapSelectOption(opt: { code: string | number; name: string }) {
  if (isMultiSelect.value) {
    const c = String(opt.code)
    if (multiDraft.value.includes(c)) multiDraft.value = multiDraft.value.filter((x) => x !== c)
    else multiDraft.value = [...multiDraft.value, c]
    return
  }
  const val = props.item.valueType === 'object' ? { code: opt.code, name: opt.name } : String(opt.code)
  commit(val, 'pickChange')
  selectSheetVisible.value = false
}

function onConfirmMultiSelect() {
  const picked = resolvedSelectOptions.value.filter((o: any) =>
    multiDraft.value.includes(String(o.code)),
  )
  const val =
    props.item.valueType === 'object'
      ? picked.map((o: any) => ({ code: o.code, name: o.name }))
      : picked.map((o: any) => String(o.code))
  commit(val, 'pickChange')
  selectSheetVisible.value = false
}

// ─── Address & Cascader ─────────────────────────────────────────
const cascaderVisible = ref(false)
const cascaderLoading = ref(false)
const cascaderError = ref('')
const cascaderPath = ref<Array<{ code: string; name: string }>>([])
const cascaderLevelOpts = ref<Array<Array<{ code: string; name: string; child?: any[] }>>>([])
const activeCascaderTab = ref(0)

const hasAddressMapShortcut = computed(
  () => resolved.value.controlId === 'address-control' && p.value.taskType === 'map',
)

const pathDisplay = computed(() => {
  const v = props.field?.value
  if (Array.isArray(v) && v.length) {
    return v.map((x: any) => (x && typeof x === 'object' ? x.name || x.code : x)).join(' / ')
  }
  if (v && typeof v === 'object' && 'name' in v) return String((v as any).name || '')
  return typeof v === 'string' ? v : ''
})

function toCascaderNodes(raw: any[]): Array<{ code: string; name: string; child?: any[] }> {
  return (raw || []).map((n: any) => ({
    code: String(n.value ?? n.code ?? n.adcode ?? n.name ?? n.label ?? ''),
    name: String(n.label ?? n.name ?? n.value ?? n.code ?? ''),
    child: Array.isArray(n.children)
      ? toCascaderNodes(n.children)
      : Array.isArray(n.child)
        ? toCascaderNodes(n.child)
        : undefined,
  }))
}

async function openCascaderSheet() {
  if (isDisabled.value) return
  cascaderVisible.value = true
  cascaderError.value = ''
  cascaderPath.value = []
  activeCascaderTab.value = 0

  const staticOpts = props.item.initOptions
  if (Array.isArray(staticOpts) && staticOpts.length) {
    cascaderLevelOpts.value = [toCascaderNodes(staticOpts as any[])]
    return
  }
  if (resolved.value.controlId === 'address-control') {
    const fetcher = resolveAddressFetcher(
      props.formCore as any,
      hostHandlers.value?.loadAddressChildren
        ? (parent, ctx) =>
            hostHandlers.value!.loadAddressChildren!(parent, { ...ctx, item: props.item })
        : undefined,
    )
    if (fetcher.mode !== 'sample') {
      cascaderLoading.value = true
      try {
        const root = await fetcher.fetchRoot(String(p.value.url || ''), Number(p.value.mapLevel || 3))
        cascaderLevelOpts.value = [root.length ? toCascaderNodes(root) : toCascaderNodes(SAMPLE_AREA_OPTIONS as any[])]
      } catch {
        cascaderLevelOpts.value = [toCascaderNodes(SAMPLE_AREA_OPTIONS as any[])]
      } finally {
        cascaderLoading.value = false
      }
      return
    }
  }
  cascaderLevelOpts.value = [toCascaderNodes(SAMPLE_AREA_OPTIONS as any[])]
}

async function onPickCascaderOption(opt: { code: string; name: string; child?: any[] }) {
  const lvl = activeCascaderTab.value
  const nextPath = [...cascaderPath.value.slice(0, lvl), { code: opt.code, name: opt.name }]
  cascaderPath.value = nextPath

  const maxDepth = Number(p.value.mapLevel || 3)
  if (Array.isArray(opt.child) && opt.child.length) {
    cascaderLevelOpts.value = [...cascaderLevelOpts.value.slice(0, lvl + 1), opt.child]
    activeCascaderTab.value = lvl + 1
    return
  }

  if (resolved.value.controlId === 'address-control' && nextPath.length < maxDepth) {
    const fetcher = resolveAddressFetcher(
      props.formCore as any,
      hostHandlers.value?.loadAddressChildren
        ? (parent, ctx) =>
            hostHandlers.value!.loadAddressChildren!(parent, { ...ctx, item: props.item })
        : undefined,
    )
    if (fetcher.mode !== 'sample') {
      cascaderLoading.value = true
      cascaderError.value = ''
      try {
        const children = await fetcher.loadChild(
          { value: opt.code, label: opt.name },
          {
            url: String(p.value.url || ''),
            path: nextPath.slice(0, -1).map((x) => ({ value: x.code, label: x.name })),
            maxLevel: maxDepth,
          },
        )
        const nodes = toCascaderNodes(children)
        if (nodes.length) {
          cascaderLevelOpts.value = [...cascaderLevelOpts.value.slice(0, lvl + 1), nodes]
          activeCascaderTab.value = lvl + 1
          return
        }
      } catch {
        cascaderError.value = msg.value.regionLoadFailed
        return
      } finally {
        cascaderLoading.value = false
      }
    }
  }

  commit(nextPath, 'pickChange')
  cascaderVisible.value = false
}

async function onAddressMapTap() {
  if (isDisabled.value) return
  const handler = hostHandlers.value?.launchTask
  if (typeof handler === 'function') {
    try {
      const res = await handler({
        key: props.item.key,
        taskType: 'map',
        taskCategory: 'TASKS',
        item: props.item,
        field: props.field,
      })
      if (res !== undefined) commit(res, 'pickChange')
    } catch {
      /* ignore */
    }
  }
}

// ─── Search Suggest ─────────────────────────────────────────────
const searchOptions = ref<SearchResultOption[]>([])
const searchLoading = ref(false)
const searchOpen = ref(false)
let searchTimer: ReturnType<typeof setTimeout> | null = null

function onSearchInput(e: Event) {
  const val = (e.target as HTMLInputElement).value
  localText.value = val
  if (searchTimer) clearTimeout(searchTimer)
  const kw = val.trim()
  if (!kw) {
    searchOptions.value = []
    searchOpen.value = false
    return
  }
  searchOpen.value = true
  searchTimer = setTimeout(async () => {
    searchLoading.value = true
    try {
      if (typeof hostHandlers.value?.searchSuggest === 'function') {
        const list = await hostHandlers.value.searchSuggest(kw, { item: props.item })
        searchOptions.value = normalizeSearchResults(list as any[], p.value.valueCustomKey)
      } else {
        searchOptions.value = SAMPLE_COMPANY_NAMES.filter((n) => n.includes(kw)).map((n, idx) => ({
          code: `SAMPLE_${idx}`,
          name: n,
          raw: { code: `SAMPLE_${idx}`, name: n },
        }))
      }
    } finally {
      searchLoading.value = false
    }
  }, 180)
}

function onPickSearchOption(opt: SearchResultOption) {
  localText.value = opt.name
  searchOpen.value = false
  searchOptions.value = []
  commit(mapSearchPickToValue(opt, p.value.extraResKeys), 'searchChange')
}

function onSearchBlur() {
  focused.value = false
  setTimeout(() => {
    searchOpen.value = false
  }, 160)
  if (resolveAllowFreeText(p.value as any)) {
    commit(mapFreeTextToSearchValue(localText.value), 'searchChange')
  }
}

// ─── Date & DateRange (year / month / day / minDate / maxDate / longTerm) ──
const dateConfig = computed(() => resolveDateGranularity(props.item as any))
const dateSheetVisible = ref(false)
const dateTarget = ref<'single' | 'start' | 'end'>('single')
const now = new Date()
const pickedYear = ref(now.getFullYear())
const pickedMonth = ref(now.getMonth() + 1)
const pickedDay = ref(now.getDate())

const minDateStr = computed(() => String(p.value.minDate || '').trim())
const maxDateStr = computed(() => String(p.value.maxDate || '').trim())
const allowLongTerm = computed(() => Boolean(p.value.allowLongTerm ?? (props.item.type === 'dateRange')))

const dateRangePair = computed<[string, string]>(() => {
  const v = props.field?.value
  if (Array.isArray(v)) return [String(v[0] || ''), String(v[1] || '')]
  if (v && typeof v === 'object') return [String((v as any).start || ''), String((v as any).end || '')]
  return ['', '']
})

const yearsList = computed(() => {
  const cur = new Date().getFullYear()
  const minY = minDateStr.value ? Number(minDateStr.value.slice(0, 4)) || cur - 60 : cur - 60
  const maxY = maxDateStr.value ? Number(maxDateStr.value.slice(0, 4)) || cur + 20 : cur + 20
  const arr: number[] = []
  for (let y = maxY; y >= minY; y--) arr.push(y)
  return arr
})
const monthsList = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]
const daysInPickedMonth = computed(() => {
  const max = new Date(pickedYear.value, pickedMonth.value, 0).getDate()
  return Array.from({ length: max }, (_, i) => i + 1)
})

function openDateSheet(target: 'single' | 'start' | 'end' = 'single') {
  if (isDisabled.value) return
  dateTarget.value = target
  const raw =
    target === 'start'
      ? dateRangePair.value[0]
      : target === 'end'
        ? dateRangePair.value[1]
        : String(props.field?.value || '')
  const m = raw.match(/^(\d{4})(?:-(\d{1,2}))?(?:-(\d{1,2}))?/)
  if (m) {
    pickedYear.value = Number(m[1])
    if (m[2]) pickedMonth.value = Number(m[2])
    if (m[3]) pickedDay.value = Number(m[3])
  }
  dateSheetVisible.value = true
}

function confirmDate() {
  const pad = (n: number) => String(n).padStart(2, '0')
  let val = `${pickedYear.value}-${pad(pickedMonth.value)}-${pad(pickedDay.value)}`
  if (dateConfig.value.granularity === 'year') val = String(pickedYear.value)
  else if (dateConfig.value.granularity === 'month') val = `${pickedYear.value}-${pad(pickedMonth.value)}`
  if (dateTarget.value === 'start') {
    commit([val, dateRangePair.value[1]], 'pickChange')
  } else if (dateTarget.value === 'end') {
    commit([dateRangePair.value[0], val], 'pickChange')
  } else {
    commit(val, 'pickChange')
  }
  dateSheetVisible.value = false
}

const datePlaceholderText = computed(() => {
  if (props.item.placeholder) return props.item.placeholder
  if (locale.value === 'en-US') {
    if (dateConfig.value.granularity === 'year') return msg.value.datePlaceholderYear
    if (dateConfig.value.granularity === 'month') return msg.value.datePlaceholderMonth
    return msg.value.datePlaceholderDay
  }
  return dateConfig.value.placeholder
})

function isLongTermToken(v?: string): boolean {
  return v === '长期' || v === 'long_term' || v === 'Long-term'
}

function formatDateDisplay(v?: string, fallback = ''): string {
  if (!v) return fallback
  if (isLongTermToken(v)) return msg.value.dateLongTerm
  return v
}

function pickLongTermDate() {
  if (isDisabled.value) return
  const token = msg.value.dateLongTermValue
  if (props.item.type === 'dateRange') {
    commit([dateRangePair.value[0], token], 'pickChange')
  } else {
    commit(token, 'pickChange')
  }
  dateSheetVisible.value = false
}

// ─── Agreement ──────────────────────────────────────────────────
const agreementConfig = computed(() =>
  resolveAgreementConfig(props.item as any, { defaultFalseValue: '' }),
)
const agreeChecked = computed(() =>
  isAgreementChecked(props.field?.value, agreementConfig.value),
)
const activeAgreementDoc = ref<AgreementDocItem | null>(null)
const agreeSheetOpen = computed({
  get: () => Boolean(activeAgreementDoc.value),
  set: (v: boolean) => {
    if (!v) activeAgreementDoc.value = null
  },
})

function toggleAgreement() {
  if (isDisabled.value) return
  commit(
    agreeChecked.value ? agreementConfig.value.falseValue : agreementConfig.value.trueValue,
    'pickChange',
  )
}

// ─── Slider ─────────────────────────────────────────────────────
const sliderVal = computed(() => Number(props.field?.value ?? p.value.min ?? 0))
function onSliderInput(e: Event) {
  commit(Number((e.target as HTMLInputElement).value), 'pickChange')
}

// ─── VerifyCode ─────────────────────────────────────────────────
const verifyCfg = computed(() => ({
  countdownSeconds: resolveVerifyCountTime(p.value as any),
  maxlength: resolveVerifyMaxlength(p.value as any),
  buttonText:
    p.value.verifyText || p.value.btnText || p.value.sendText
      ? resolveVerifyText(p.value as any)
      : msg.value.verifyCodeButton,
}))
const verifyRemain = ref(0)
let verifyTimer: ReturnType<typeof setInterval> | null = null

async function onSendCode() {
  if (isDisabled.value || verifyRemain.value > 0) return
  localGuardError.value = ''
  // 发码前联动校验前置手机号合法性（若显式配置 mobileKey/phoneFieldKey 或存在同表手机号字段）
  const explicitPhoneKey = p.value.mobileKey || p.value.bindMobileKey || p.value.phoneFieldKey
  const allFields = (props.formCore as any)?.fields || {}
  const candidatePhoneKey =
    explicitPhoneKey ||
    (allFields.mobile ? 'mobile' : allFields.phone ? 'phone' : '')
  if (candidatePhoneKey && allFields[candidatePhoneKey]) {
    const rawPhone = String(allFields[candidatePhoneKey].value ?? '').trim()
    const check = rawPhone
      ? validateCnMobile(rawPhone, {
          allowInternational: Boolean(p.value.allowInternational || locale.value === 'en-US'),
          locale: locale.value,
        })
      : { valid: false, reason: msg.value.valMobileRequiredBeforeCode }
    if (!check.valid) {
      localGuardError.value = check.reason || msg.value.valMobileRequiredBeforeCode
      return
    }
  }
  if (typeof hostHandlers.value?.sendVerifyCode === 'function') {
    await hostHandlers.value.sendVerifyCode({
      item: props.item,
    })
  }
  verifyRemain.value = verifyCfg.value.countdownSeconds
  verifyTimer = setInterval(() => {
    verifyRemain.value -= 1
    if (verifyRemain.value <= 0 && verifyTimer) {
      clearInterval(verifyTimer)
      verifyTimer = null
    }
  }, 1000)
}

// ─── ImageUpload & FileUpload (含体积/格式拦截 + 大图预览) ─────────
const uploadCfg = computed(() => ({
  maxCount: resolveUploadMaxCount(p.value as any),
  maxSizeMB: typeof p.value.maxSizeMB === 'number' ? p.value.maxSizeMB : 10,
  accept: Array.isArray(p.value.accept)
    ? p.value.accept
    : typeof p.value.accept === 'string'
      ? p.value.accept.split(',').map((s: string) => s.trim()).filter(Boolean)
      : undefined,
}))
const lightboxUrl = ref('')
const uploadFiles = computed<Array<{ url: string; name?: string; size?: number }>>(() => {
  const v = props.field?.value
  if (Array.isArray(v)) {
    return v.map((x: any) =>
      typeof x === 'string' ? { url: x } : { url: x.url || x.path || '', name: x.name, size: x.size },
    )
  }
  return []
})

async function onPickUploadFile(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file || isDisabled.value) return
  localGuardError.value = ''
  const check = validateUploadFile(
    { name: file.name, size: file.size, type: file.type },
    { maxSizeMB: uploadCfg.value.maxSizeMB, accept: uploadCfg.value.accept, locale: locale.value },
  )
  if (!check.valid) {
    localGuardError.value = check.reason || msg.value.uploadGuardFallback
    return
  }
  let url = URL.createObjectURL(file)
  if (typeof hostHandlers.value?.uploadFile === 'function') {
    const res = await hostHandlers.value.uploadFile(
      { name: file.name, size: file.size, raw: file },
      { item: props.item },
    )
    if (res?.url) url = res.url
  }
  commit([...uploadFiles.value, { url, name: file.name, size: file.size }], 'pickChange')
}

function onRemoveUpload(idx: number) {
  if (isDisabled.value) return
  localGuardError.value = ''
  commit(
    uploadFiles.value.filter((_, i) => i !== idx),
    'pickChange',
  )
}

// ─── Universal Controls: Switch / RadioGroup / CheckboxGroup / Stepper / Rate ─
const switchActiveVal = computed(() => (p.value.activeValue !== undefined ? p.value.activeValue : true))
const switchInactiveVal = computed(() => (p.value.inactiveValue !== undefined ? p.value.inactiveValue : false))
const switchChecked = computed(() => props.field?.value === switchActiveVal.value)
function onToggleSwitch() {
  if (isDisabled.value) return
  commit(switchChecked.value ? switchInactiveVal.value : switchActiveVal.value, 'pickChange')
}

const chipOptions = computed<Array<{ code: string | number; name: string; disabled?: boolean }>>(() =>
  resolvedSelectOptions.value,
)
function onPickRadioChip(opt: { code: string | number; name: string; disabled?: boolean }) {
  if (isDisabled.value || opt.disabled) return
  const val = props.item.valueType === 'object' ? { code: opt.code, name: opt.name } : String(opt.code)
  commit(val, 'pickChange')
}
function isRadioChipActive(code: string | number): boolean {
  const v = props.field?.value
  const cur = v && typeof v === 'object' ? (v as any).code : v
  return cur != null && String(cur) === String(code)
}
const checkboxSelectedCodes = computed<string[]>(() => {
  const v = props.field?.value
  if (!Array.isArray(v)) return []
  return v.map((x: any) => String(x && typeof x === 'object' ? x.code : x)).filter(Boolean)
})
function onToggleCheckboxChip(opt: { code: string | number; name: string; disabled?: boolean }) {
  if (isDisabled.value || opt.disabled) return
  localGuardError.value = ''
  const code = String(opt.code)
  const cur = checkboxSelectedCodes.value
  let nextCodes: string[]
  if (cur.includes(code)) {
    const minSel = typeof p.value.minSelect === 'number' ? p.value.minSelect : 0
    if (cur.length - 1 < minSel) {
      localGuardError.value = msg.value.minSelectError(minSel)
      return
    }
    nextCodes = cur.filter((x) => x !== code)
  } else {
    const maxSel = typeof p.value.maxSelect === 'number' ? p.value.maxSelect : 999
    if (cur.length >= maxSel) {
      localGuardError.value = msg.value.maxSelectError(maxSel)
      return
    }
    nextCodes = [...cur, code]
  }
  const picked = chipOptions.value.filter((o) => nextCodes.includes(String(o.code)))
  const val =
    props.item.valueType === 'object'
      ? picked.map((o) => ({ code: o.code, name: o.name }))
      : picked.map((o) => String(o.code))
  commit(val, 'pickChange')
}

const stepperMin = computed(() => (typeof p.value.min === 'number' ? p.value.min : 0))
const stepperMax = computed(() => (typeof p.value.max === 'number' ? p.value.max : 9999))
const stepperStep = computed(() => (typeof p.value.step === 'number' && p.value.step > 0 ? p.value.step : 1))
const stepperVal = computed(() => {
  const raw = props.field?.value
  if (raw === undefined || raw === null || raw === '') return stepperMin.value
  const n = Number(raw)
  return Number.isFinite(n) ? n : stepperMin.value
})
function stepBy(delta: number) {
  if (isDisabled.value) return
  const next = Math.min(stepperMax.value, Math.max(stepperMin.value, stepperVal.value + delta))
  commit(next, 'pickChange')
}

const rateCount = computed(() => {
  const raw = typeof p.value.max === 'number' ? p.value.max : p.value.count
  return typeof raw === 'number' && raw > 0 ? raw : 5
})
const rateVal = computed(() => {
  const n = Number(props.field?.value)
  return Number.isFinite(n) ? n : 0
})
function onPickRate(star: number) {
  if (isDisabled.value) return
  commit(star, 'pickChange')
}

// ─── Repeatable List (可重复列表，如紧急联系人) ───────────────────
const listSubItems = computed<any[]>(() => {
  const raw = (props.item as any).subItems || (props.item.props as any)?.subItems
  return Array.isArray(raw) ? raw : []
})
const listMeta = computed<Record<string, any>>(
  () => (props.item as any).listMeta || (props.item.props as any)?.listMeta || {},
)
const listRows = computed<Array<Record<string, any>>>(() =>
  Array.isArray(props.field?.value) ? props.field.value : [],
)
const listMinItems = computed(() => Number(listMeta.value.minItems ?? 0))
const listMaxItems = computed(() =>
  listMeta.value.maxItems != null ? Number(listMeta.value.maxItems) : 20,
)
const canAddListRow = computed(
  () => !isDisabled.value && listRows.value.length < listMaxItems.value,
)
const canRemoveListRow = computed(
  () =>
    !isDisabled.value &&
    listMeta.value.removable !== false &&
    listRows.value.length > listMinItems.value,
)
const listValidation = computed(() =>
  validateListSubItems(props.item as any, listRows.value, locale.value),
)

function getListSubValue(row: Record<string, any>, sub: any): string {
  const v = row?.[sub.key]
  if (v && typeof v === 'object') return String(v.code ?? v.name ?? '')
  return v == null ? '' : String(v)
}

function onUpdateListCell(rowIdx: number, sub: any, rawVal: string) {
  const nextRows = listRows.value.map((r, i) => {
    if (i !== rowIdx) return r
    let nextVal: any = rawVal
    if (sub.type === 'select' && Array.isArray(sub.initOptions) && sub.valueType === 'object') {
      const hit = sub.initOptions.find((o: any) => String(o.code) === String(rawVal))
      nextVal = hit ? { code: hit.code, name: hit.name } : rawVal
    }
    return { ...(r || {}), [sub.key]: nextVal }
  })
  commit(nextRows, 'inputBlur')
}

function onAddListRow() {
  if (!canAddListRow.value) return
  const emptyRow: Record<string, any> = {}
  for (const sub of listSubItems.value) {
    if (sub.defaultValue !== undefined) emptyRow[sub.key] = sub.defaultValue
  }
  commit([...listRows.value, emptyRow], 'pickChange')
}

function onRemoveListRow(rowIdx: number) {
  if (!canRemoveListRow.value) return
  commit(
    listRows.value.filter((_, i) => i !== rowIdx),
    'pickChange',
  )
}

// ─── ReadOnly / Review Mode Display Summary ──────────────────────
const reviewRawText = computed(() => {
  if (resolved.value.controlId === 'select-control') return selectDisplay.value
  if (
    resolved.value.controlId === 'address-control' ||
    resolved.value.controlId === 'cascader-control'
  ) {
    return pathDisplay.value
  }
  if (resolved.value.controlId === 'agreement-control') {
    return agreeChecked.value ? msg.value.agreementChecked : msg.value.agreementUnchecked
  }
  if (resolved.value.controlId === 'slider-control') {
    return String(sliderVal.value)
  }
  const raw = localText.value.trim()
  return raw ? formatInputDisplayValue(raw, props.item as any) : ''
})

const reviewDisplayText = computed(() => {
  const txt = reviewRawText.value
  if (!txt) return msg.value.reviewEmpty
  if (sensitiveField.value && !revealSensitive.value) {
    return maskSensitiveValue(localText.value, props.item as any)
  }
  return txt
})

onBeforeUnmount(() => {
  if (searchTimer) clearTimeout(searchTimer)
  if (verifyTimer) clearInterval(verifyTimer)
})
</script>

<template>
  <div
    class="fs-field"
    :class="[
      isTopLayout ? 'fs-field--top' : 'fs-field--inline',
      `fs-field--${status}`,
      { 'is-focused': focused, 'is-disabled': isDisabled },
    ]"
    :data-modern-skin="skinId"
    :data-field-key="item.key"
    :data-has-error="status === 'error' ? '1' : undefined"
    :style="{ '--fs-label-width': labelWidthCss }"
  >
    <!-- 0. 只读审阅与脱敏态（Review Mode：高对比度，适合信贷复核与确认页） -->
    <div v-if="isReadonlyMode" class="fs-review" data-testid="modern-review-row">
      <div class="fs-review__head">
        <span class="fs-review__label">{{ item.label || taskMeta?.label || agreementConfig.displayLabel }}</span>
        <button
          v-if="sensitiveField && reviewRawText"
          type="button"
          class="fs-review__eye"
          data-testid="review-mask-toggle"
          @click="revealSensitive = !revealSensitive"
        >
          {{ revealSensitive ? msg.reviewHide : msg.reviewReveal }}
        </button>
      </div>

      <div v-if="taskMeta" class="fs-review__val-row">
        <img v-if="signatureThumbUrl" :src="signatureThumbUrl" class="fs-sig-thumb" :alt="msg.signatureAltSigned" />
        <span class="fs-task-pill" :class="{ 'is-done': taskCompleted }">{{ taskStatusText }}</span>
      </div>

      <div v-else-if="resolved.controlId === 'image-upload-control'" class="fs-review__val-row">
        <div v-if="uploadFiles.length" class="fs-upload-grid">
          <div v-for="(img, idx) in uploadFiles" :key="img.url + idx" class="fs-upload-thumb">
            <img :src="img.url" :alt="img.name || msg.uploadImageAlt" />
          </div>
        </div>
        <span v-else class="fs-review__empty">{{ msg.reviewNotUploaded }}</span>
      </div>

      <div v-else-if="item.type === 'list' || resolved.controlId === 'list-control'" class="fs-review__list">
        <div v-if="!listRows.length" class="fs-review__empty">{{ msg.reviewNoItems }}</div>
        <div v-for="(row, rIdx) in listRows" :key="rIdx" class="fs-review__subcard">
          <div class="fs-review__subhead">{{ msg.listItemTitle(rIdx + 1) }}</div>
          <div v-for="sub in listSubItems" :key="sub.key" class="fs-review__subline">
            <span class="fs-review__subk">{{ sub.label || sub.key }}</span>
            <span class="fs-review__subv">{{ getListSubValue(row, sub) || '—' }}</span>
          </div>
        </div>
      </div>

      <div v-else class="fs-review__val" :class="{ 'is-empty': !reviewRawText }">
        {{ reviewDisplayText }}
      </div>
    </div>

    <!-- 1. 外跳任务与签名：金融级状态卡片行（支持内置 Canvas 手写签名板；若宿主通过 customControls 显式覆写则让位） -->
    <div v-else-if="taskMeta && !customControlComp" class="fs-task-row" @click="onLaunchTask">
      <div class="fs-task-row__left">
        <span class="fs-task-row__icon" :class="{ 'is-done': taskCompleted }">
          <svg v-if="taskCompleted" viewBox="0 0 16 16" fill="none">
            <path d="M3.5 8.5L6.5 11.5L12.5 4.8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
          <svg v-else viewBox="0 0 16 16" fill="none">
            <rect x="2.5" y="2.5" width="11" height="11" rx="2.5" stroke="currentColor" stroke-width="1.4" />
            <path d="M5.5 8h5M8 5.5v5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" />
          </svg>
        </span>
        <div class="fs-task-row__meta">
          <div class="fs-task-row__label">
            <span v-if="isRequired" class="fs-req">*</span>{{ item.label || taskMeta.label }}
          </div>
          <div class="fs-task-row__sub">{{ taskMeta.taskCategory }} · {{ taskMeta.taskType }}</div>
        </div>
      </div>
      <div class="fs-task-row__right">
        <img v-if="signatureThumbUrl" :src="signatureThumbUrl" class="fs-sig-thumb" :alt="msg.signatureAltPreview" />
        <span class="fs-task-pill" :class="{ 'is-done': taskCompleted }">
          {{ taskStatusText }}
          <span v-if="!taskCompleted && !isDisabled" class="fs-chevron">›</span>
        </span>
      </div>
      <ModernSignaturePad
        v-if="taskMeta.taskType === 'signature'"
        v-model:visible="signaturePadVisible"
        :title="item.label || msg.signatureTitle"
        @confirm="onConfirmSignature"
      />
    </div>

    <!-- 2. 协议确认（若宿主通过 customControls 显式覆写则让位） -->
    <div v-else-if="resolved.controlId === 'agreement-control' && !customControlComp" class="fs-agree">
      <button
        type="button"
        class="fs-agree__check"
        :class="{ 'is-checked': agreeChecked }"
        :disabled="isDisabled"
        @click="toggleAgreement"
      >
        <svg v-if="agreeChecked" viewBox="0 0 14 14" fill="none">
          <path d="M3 7.2L5.8 10L11 4.2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </button>
      <div class="fs-agree__body">
        <div class="fs-agree__text" @click="toggleAgreement">
          <span v-if="isRequired" class="fs-req">*</span>{{ agreementConfig.displayLabel }}
        </div>
        <div v-if="agreementConfig.hasAgreementLinks" class="fs-agree__links">
          <button
            v-for="doc in agreementConfig.agreements"
            :key="doc.title"
            type="button"
            class="fs-agree__link"
            @click="activeAgreementDoc = doc"
          >
            {{ locale === 'en-US' ? doc.title : `《${doc.title}》` }}
          </button>
        </div>
      </div>
      <ModernBottomSheet
        v-model:visible="agreeSheetOpen"
        :title="activeAgreementDoc?.title || msg.agreementDetailTitle"
        :cancel-text="msg.close"
      >
        <div class="fs-doc-body">
          {{ activeAgreementDoc?.content || activeAgreementDoc?.url || agreementConfig.displayLabel }}
        </div>
      </ModernBottomSheet>
    </div>

    <!-- 3. 常规表单行（label + control） -->
    <div v-else class="fs-row">
      <label class="fs-label">
        <span v-if="isRequired" class="fs-req">*</span>{{ item.label }}
      </label>

      <div class="fs-control-wrap">
        <!-- 3.0 宿主自定义控件插槽（按 item.key → item.type → item.render 优先匹配） -->
        <template v-if="customControlComp">
          <div class="fs-custom-control" data-custom-control="1">
            <component
              :is="customControlComp"
              :item="item"
              :field="field"
              :value="field?.value"
              :model-value="field?.value"
              :disabled="isDisabled"
              :readonly="isReadonlyMode"
              :err-msg="feedbackMsg"
              :locale="locale"
              :form-core="formCore"
              :host-handlers="hostHandlers"
              :on-change="onCustomControlChange"
              :on-blur="onCustomControlBlur"
              @update:model-value="(v: any) => onCustomControlChange(v)"
              @change="(v: any, ev?: string) => onCustomControlChange(v, ev)"
              @blur="(v?: any) => onCustomControlBlur(v)"
            />
          </div>
        </template>

        <!-- 3a. Textarea -->
        <template v-else-if="resolved.controlId === 'input-control' && item.type === 'textarea'">
          <div class="fs-input-box fs-input-box--area">
            <textarea
              :value="localText"
              class="fs-textarea"
              rows="3"
              :placeholder="item.placeholder || msg.inputPlaceholder"
              :disabled="isDisabled"
              :maxlength="maxlength"
              @focus="focused = true"
              @input="onInputInput"
              @blur="onInputBlur"
            />
            <div v-if="maxlength" class="fs-counter">{{ localText.length }}/{{ maxlength }}</div>
          </div>
        </template>

        <!-- 3b. Input / Number / Phone / Idcard / BankCard (支持前后缀单位槽) -->
        <template v-else-if="resolved.controlId === 'input-control'">
          <div class="fs-input-box" @click="onInputTap">
            <span v-if="p.prefix" class="fs-affix fs-affix--prefix">{{ p.prefix }}</span>
            <input
              ref="inputElRef"
              :value="displayInputText"
              :type="inputType"
              :inputmode="inputMode"
              :readonly="useCustomKeyboard"
              class="fs-input"
              :class="{ 'is-custom-kb': useCustomKeyboard }"
              :placeholder="item.placeholder || msg.inputPlaceholder"
              :disabled="isDisabled"
              :maxlength="useCustomKeyboard ? undefined : maxlength"
              :data-keyboard-kind="keyboardKind"
              @focus="onInputFocus"
              @input="onInputInput"
              @blur="onInputBlur"
            />
            <span v-if="p.suffix || p.unit" class="fs-affix fs-affix--suffix">{{ p.suffix || p.unit }}</span>
            <button
              v-if="useCustomKeyboard && keyboardMeta.badge"
              type="button"
              class="fs-kb-tag"
              :title="msg.keyboardHintWithSystem(keyboardMeta.title)"
              @click.stop="onSwitchToNativeKb"
            >
              {{ keyboardMeta.badge }}
            </button>
            <button
              v-else-if="policyAllowsCustomKb && forceNativeKb"
              type="button"
              class="fs-kb-tag"
              :title="msg.switchToSoftKeyboardTitle"
              @click.stop="onSwitchToCustomKb"
            >
              {{ msg.switchToSoftKeyboard }}
            </button>
            <button
              v-if="clearable && localText && !isDisabled"
              type="button"
              class="fs-clear-btn"
              :aria-label="msg.clear"
              @mousedown.prevent="onClearInput"
              @click.stop="onClearInput"
            >
              ×
            </button>
          </div>
          <div v-if="fintechPreview" class="fs-fintech-hint">{{ fintechPreview }}</div>
          <ModernNumberKeyboard
            v-if="useCustomKeyboard"
            v-model:visible="customKbVisible"
            :kind="keyboardKind"
            :label="item.label"
            :display-value="displayInputText"
            :maxlength="maxlength"
            @key="onKbKey"
            @backspace="onKbBackspace"
            @clear="onKbClear"
            @done="onKbDone"
            @switch-native="onSwitchToNativeKb"
          />
        </template>

        <!-- 3c. Select (single / multi) -->
        <template v-else-if="resolved.controlId === 'select-control'">
          <div class="fs-trigger-box" @click="openSelectSheet">
            <span class="fs-trigger-val" :class="{ 'is-placeholder': !selectDisplay }">
              {{ selectDisplay || item.placeholder || msg.selectPlaceholder }}
            </span>
            <span class="fs-chevron">›</span>
          </div>
          <ModernBottomSheet
            v-model:visible="selectSheetVisible"
            :title="p.dialogTitle || item.label || msg.selectPlaceholder"
            :show-confirm="isMultiSelect"
            :searchable="resolvedSelectOptions.length > 6"
            @search="selectSearchQuery = $event"
            @confirm="onConfirmMultiSelect"
          >
            <div v-if="selectLoading" class="fs-sheet-empty">{{ msg.loadingOptions }}</div>
            <div v-else-if="!filteredSelectOptions.length" class="fs-sheet-empty">{{ msg.noOptions }}</div>
            <div v-else class="fs-opt-list">
              <button
                v-for="opt in filteredSelectOptions"
                :key="String(opt.code)"
                type="button"
                class="fs-opt-item"
                :class="{ 'is-active': isOptionActive(opt.code) }"
                @click="onTapSelectOption(opt)"
              >
                <span>{{ opt.name }}</span>
                <span v-if="isOptionActive(opt.code)" class="fs-opt-check">✓</span>
              </button>
            </div>
          </ModernBottomSheet>
        </template>

        <!-- 3d. Address & Cascader -->
        <template
          v-else-if="
            resolved.controlId === 'address-control' || resolved.controlId === 'cascader-control'
          "
        >
          <div class="fs-trigger-box" @click="openCascaderSheet">
            <span class="fs-trigger-val" :class="{ 'is-placeholder': !pathDisplay }">
              {{
                pathDisplay ||
                item.placeholder ||
                (resolved.controlId === 'address-control' ? msg.selectAddressPlaceholder : msg.selectPlaceholder)
              }}
            </span>
            <button
              v-if="hasAddressMapShortcut"
              type="button"
              class="fs-map-pill"
              @click.stop="onAddressMapTap"
            >
              {{ msg.mapPicker }}
            </button>
            <span class="fs-chevron">›</span>
          </div>
          <ModernBottomSheet
            v-model:visible="cascaderVisible"
            :title="p.dialogTitle || item.label || msg.selectRegionTitle"
          >
            <div class="fs-cascader-tabs">
              <button
                v-for="(node, idx) in cascaderPath"
                :key="node.code"
                type="button"
                class="fs-ctab"
                :class="{ 'is-active': activeCascaderTab === idx }"
                @click="activeCascaderTab = idx"
              >
                {{ node.name }}
              </button>
              <button
                v-if="cascaderLevelOpts.length > cascaderPath.length"
                type="button"
                class="fs-ctab is-active"
                @click="activeCascaderTab = cascaderPath.length"
              >
                {{ msg.selectPlaceholder }}
              </button>
            </div>
            <div v-if="cascaderLoading" class="fs-sheet-empty">{{ msg.loadingRegion }}</div>
            <div v-else-if="cascaderError" class="fs-sheet-empty is-err">{{ cascaderError }}</div>
            <div v-else class="fs-opt-list">
              <button
                v-for="opt in cascaderLevelOpts[activeCascaderTab] || []"
                :key="opt.code"
                type="button"
                class="fs-opt-item"
                :class="{ 'is-active': cascaderPath[activeCascaderTab]?.code === opt.code }"
                @click="onPickCascaderOption(opt)"
              >
                <span>{{ opt.name }}</span>
                <span
                  v-if="cascaderPath[activeCascaderTab]?.code === opt.code"
                  class="fs-opt-check"
                >
                  ✓
                </span>
              </button>
            </div>
          </ModernBottomSheet>
        </template>

        <!-- 3e. Search -->
        <template v-else-if="resolved.controlId === 'search-control'">
          <div class="fs-search-wrap">
            <div class="fs-input-box fs-input-box--search">
              <svg class="fs-search-icon" viewBox="0 0 16 16" fill="none">
                <circle cx="7.2" cy="7.2" r="4.8" stroke="currentColor" stroke-width="1.4" />
                <path d="M11 11l3 3" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" />
              </svg>
              <input
                :value="localText"
                type="text"
                class="fs-input"
                :placeholder="item.placeholder || msg.searchInputPlaceholder"
                :disabled="isDisabled"
                @focus="focused = true; if (searchOptions.length) searchOpen = true"
                @input="onSearchInput"
                @blur="onSearchBlur"
              />
              <button
                v-if="localText && !isDisabled"
                type="button"
                class="fs-clear-btn"
                @mousedown.prevent="onClearInput"
              >
                ×
              </button>
            </div>
            <div v-if="searchOpen && (searchLoading || searchOptions.length)" class="fs-search-pop">
              <div v-if="searchLoading" class="fs-search-pop__empty">{{ msg.searching }}</div>
              <button
                v-for="opt in searchOptions"
                :key="opt.code"
                type="button"
                class="fs-search-pop__item"
                @mousedown.prevent="onPickSearchOption(opt)"
              >
                {{ opt.name }}
              </button>
            </div>
          </div>
        </template>

        <!-- 3f. Date & DateRange (含 minDate/maxDate 与“长期有效”快捷项) -->
        <template
          v-else-if="
            resolved.controlId === 'date-control' || resolved.controlId === 'date-range-control'
          "
        >
          <div
            v-if="resolved.controlId === 'date-range-control'"
            class="fs-daterange"
            data-testid="modern-daterange-control"
          >
            <button type="button" class="fs-daterange__btn" :disabled="isDisabled" @click="openDateSheet('start')">
              <span :class="{ 'is-placeholder': !dateRangePair[0] }">{{ formatDateDisplay(dateRangePair[0], msg.dateStart) }}</span>
            </button>
            <span class="fs-daterange__sep">{{ msg.dateTo }}</span>
            <button type="button" class="fs-daterange__btn" :disabled="isDisabled" @click="openDateSheet('end')">
              <span :class="{ 'is-placeholder': !dateRangePair[1] }">{{ formatDateDisplay(dateRangePair[1], msg.dateEnd) }}</span>
            </button>
            <button
              v-if="allowLongTerm && !isDisabled"
              type="button"
              class="fs-longterm-btn"
              :class="{ 'is-active': isLongTermToken(dateRangePair[1]) }"
              data-testid="modern-date-longterm"
              @click="pickLongTermDate"
            >
              {{ msg.dateLongTerm }}
            </button>
          </div>
          <div v-else class="fs-trigger-box" @click="openDateSheet('single')">
            <span class="fs-trigger-val" :class="{ 'is-placeholder': !field?.value }">
              {{ formatDateDisplay(field?.value ? String(field.value) : '', datePlaceholderText) }}
            </span>
            <button
              v-if="allowLongTerm && !isDisabled"
              type="button"
              class="fs-longterm-btn"
              :class="{ 'is-active': isLongTermToken(String(field?.value || '')) }"
              @click.stop="pickLongTermDate"
            >
              {{ msg.dateLongTerm }}
            </button>
            <span class="fs-chevron">›</span>
          </div>
          <ModernBottomSheet
            v-model:visible="dateSheetVisible"
            :title="item.label || datePlaceholderText"
            :show-confirm="true"
            @confirm="confirmDate"
          >
            <div v-if="minDateStr || maxDateStr" class="fs-date-bounds">
              {{ msg.dateRangeBounds(minDateStr || msg.dateUnlimited, maxDateStr || msg.dateUnlimited) }}
            </div>
            <div class="fs-date-cols">
              <div class="fs-date-col">
                <div class="fs-date-col__head">{{ msg.dateYearHead }}</div>
                <div class="fs-date-col__list">
                  <button
                    v-for="y in yearsList"
                    :key="y"
                    type="button"
                    class="fs-date-opt"
                    :class="{ 'is-active': pickedYear === y }"
                    @click="pickedYear = y"
                  >
                    {{ msg.dateYearOption(y) }}
                  </button>
                </div>
              </div>
              <div v-if="dateConfig.granularity !== 'year'" class="fs-date-col">
                <div class="fs-date-col__head">{{ msg.dateMonthHead }}</div>
                <div class="fs-date-col__list">
                  <button
                    v-for="m in monthsList"
                    :key="m"
                    type="button"
                    class="fs-date-opt"
                    :class="{ 'is-active': pickedMonth === m }"
                    @click="pickedMonth = m"
                  >
                    {{ msg.dateMonthOption(m) }}
                  </button>
                </div>
              </div>
              <div v-if="dateConfig.granularity === 'day'" class="fs-date-col">
                <div class="fs-date-col__head">{{ msg.dateDayHead }}</div>
                <div class="fs-date-col__list">
                  <button
                    v-for="d in daysInPickedMonth"
                    :key="d"
                    type="button"
                    class="fs-date-opt"
                    :class="{ 'is-active': pickedDay === d }"
                    @click="pickedDay = d"
                  >
                    {{ msg.dateDayOption(d) }}
                  </button>
                </div>
              </div>
            </div>
          </ModernBottomSheet>
        </template>

        <!-- 3g. VerifyCode -->
        <template v-else-if="resolved.controlId === 'verify-code-control'">
          <div class="fs-input-box" @click="onInputTap">
            <input
              :value="localText"
              type="tel"
              :inputmode="useCustomKeyboard ? 'none' : 'numeric'"
              :readonly="useCustomKeyboard"
              autocomplete="one-time-code"
              class="fs-input"
              :placeholder="item.placeholder || msg.verifyCodePlaceholder"
              :maxlength="verifyCfg.maxlength"
              :disabled="isDisabled"
              @focus="onInputFocus"
              @input="onInputInput"
              @blur="onInputBlur"
            />
            <button
              type="button"
              class="fs-code-btn"
              :disabled="isDisabled || verifyRemain > 0"
              @click.stop="onSendCode"
            >
              {{ verifyRemain > 0 ? `${verifyRemain}s` : verifyCfg.buttonText }}
            </button>
          </div>
          <ModernNumberKeyboard
            v-if="useCustomKeyboard"
            v-model:visible="customKbVisible"
            kind="number"
            :label="item.label || msg.verifyCodeLabel"
            :display-value="localText"
            :maxlength="verifyCfg.maxlength"
            @key="onKbKey"
            @backspace="onKbBackspace"
            @clear="onKbClear"
            @done="onKbDone"
            @switch-native="onSwitchToNativeKb"
          />
        </template>

        <!-- 3h. ImageUpload (支持点击大图预览与大小/格式前端拦截) -->
        <template v-else-if="resolved.controlId === 'image-upload-control'">
          <div class="fs-upload-grid">
            <div v-for="(img, idx) in uploadFiles" :key="img.url + idx" class="fs-upload-thumb">
              <img :src="img.url" :alt="img.name || msg.uploadImageAlt" @click="lightboxUrl = img.url" />
              <button
                v-if="!isDisabled"
                type="button"
                class="fs-upload-del"
                @click="onRemoveUpload(idx)"
              >
                ×
              </button>
            </div>
            <label
              v-if="!isDisabled && uploadFiles.length < uploadCfg.maxCount"
              class="fs-upload-add"
            >
              <input
                type="file"
                :accept="uploadCfg.accept ? uploadCfg.accept.join(',') : 'image/*'"
                hidden
                @change="onPickUploadFile"
              />
              <span class="fs-upload-add__plus">+</span>
              <span class="fs-upload-add__txt">{{ msg.uploadAddText }}</span>
            </label>
          </div>
          <Teleport to="body">
            <div v-if="lightboxUrl" class="fs-lightbox" @click="lightboxUrl = ''">
              <img :src="lightboxUrl" :alt="msg.uploadLightboxAlt" />
            </div>
          </Teleport>
        </template>

        <!-- 3h2. FileUpload (PDF/Word/Excel 通用附件上传) -->
        <template v-else-if="resolved.controlId === 'file-upload-control'">
          <div class="fs-files" data-testid="modern-file-upload">
            <div v-for="(f, idx) in uploadFiles" :key="f.url + idx" class="fs-file-row">
              <span class="fs-file-row__name">📄 {{ f.name || f.url }}</span>
              <button v-if="!isDisabled" type="button" class="fs-list__del" @click="onRemoveUpload(idx)">{{ msg.delete }}</button>
            </div>
            <label v-if="!isDisabled && uploadFiles.length < uploadCfg.maxCount" class="fs-file-add">
              <input
                type="file"
                :accept="uploadCfg.accept ? uploadCfg.accept.join(',') : '.pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg'"
                hidden
                @change="onPickUploadFile"
              />
              <span>{{ msg.uploadFileAdd(uploadCfg.maxSizeMB) }}</span>
            </label>
          </div>
        </template>

        <!-- 3i. Switch (开关) -->
        <template v-else-if="resolved.controlId === 'switch-control'">
          <div class="fs-switch-row" data-testid="modern-switch-control">
            <button
              type="button"
              role="switch"
              :aria-checked="switchChecked"
              class="fs-switch"
              :class="{ 'is-on': switchChecked }"
              :disabled="isDisabled"
              @click="onToggleSwitch"
            >
              <span class="fs-switch__thumb" />
            </button>
            <span class="fs-switch__txt">
              {{ switchChecked ? (p.activeText || msg.switchOn) : (p.inactiveText || msg.switchOff) }}
            </span>
          </div>
        </template>

        <!-- 3i2. RadioGroup (平铺单选标签组) -->
        <template v-else-if="resolved.controlId === 'radio-group-control'">
          <div class="fs-chips" data-testid="modern-radio-group">
            <button
              v-for="opt in chipOptions"
              :key="String(opt.code)"
              type="button"
              class="fs-chip"
              :class="{ 'is-active': isRadioChipActive(opt.code) }"
              :disabled="isDisabled || opt.disabled"
              @click="onPickRadioChip(opt)"
            >
              {{ opt.name }}
            </button>
          </div>
        </template>

        <!-- 3i3. CheckboxGroup (平铺多选标签组) -->
        <template v-else-if="resolved.controlId === 'checkbox-group-control'">
          <div class="fs-chips" data-testid="modern-checkbox-group">
            <button
              v-for="opt in chipOptions"
              :key="String(opt.code)"
              type="button"
              class="fs-chip"
              :class="{ 'is-active': checkboxSelectedCodes.includes(String(opt.code)) }"
              :disabled="isDisabled || opt.disabled"
              @click="onToggleCheckboxChip(opt)"
            >
              <span v-if="checkboxSelectedCodes.includes(String(opt.code))" class="fs-chip__chk">✓</span>
              {{ opt.name }}
            </button>
          </div>
        </template>

        <!-- 3i4. Stepper (步进器) -->
        <template v-else-if="resolved.controlId === 'stepper-control'">
          <div class="fs-stepper-ctrl" data-testid="modern-stepper-control">
            <button type="button" class="fs-stepper-btn" :disabled="isDisabled || stepperVal <= stepperMin" @click="stepBy(-stepperStep)">−</button>
            <span class="fs-stepper-num">{{ stepperVal }}<span v-if="p.unit" style="font-size:12px;color:#64748b;margin-left:3px;font-weight:400">{{ p.unit }}</span></span>
            <button type="button" class="fs-stepper-btn" :disabled="isDisabled || stepperVal >= stepperMax" @click="stepBy(stepperStep)">+</button>
          </div>
        </template>

        <!-- 3i5. Rate (星级评分) -->
        <template v-else-if="resolved.controlId === 'rate-control'">
          <div class="fs-rate" data-testid="modern-rate-control">
            <button
              v-for="s in rateCount"
              :key="s"
              type="button"
              class="fs-rate-star"
              :class="{ 'is-on': s <= rateVal }"
              :disabled="isDisabled"
              @click="onPickRate(s)"
            >
              ★
            </button>
            <span v-if="rateVal > 0" class="fs-rate-txt">{{ rateVal }} / {{ rateCount }}</span>
          </div>
        </template>

        <!-- 3i6. Slider -->
        <template v-else-if="resolved.controlId === 'slider-control'">
          <div class="fs-slider-row">
            <input
              type="range"
              class="fs-slider"
              :value="sliderVal"
              :min="p.min ?? 0"
              :max="p.max ?? 100"
              :step="p.step ?? 1"
              :disabled="isDisabled"
              @input="onSliderInput"
            />
            <span class="fs-slider-val">{{ sliderVal }}</span>
          </div>
        </template>

        <!-- 3j. Repeatable List (紧急联系人/共借人/多条记录) -->
        <template v-else-if="item.type === 'list' || resolved.controlId === 'list-control'">
          <div class="fs-list" data-testid="modern-list-control">
            <div v-if="!listRows.length" class="fs-list__empty">
              {{ msg.listEmpty }}
            </div>
            <div
              v-for="(row, rowIdx) in listRows"
              :key="rowIdx"
              class="fs-list__card"
              :data-list-index="rowIdx"
            >
              <div class="fs-list__card-head">
                <span class="fs-list__card-title">{{ msg.listItemTitle(rowIdx + 1) }}</span>
                <button
                  v-if="canRemoveListRow"
                  type="button"
                  class="fs-list__del"
                  @click="onRemoveListRow(rowIdx)"
                >
                  {{ msg.delete }}
                </button>
              </div>
              <div class="fs-list__subfields">
                <div v-for="sub in listSubItems" :key="sub.key" class="fs-list__subrow">
                  <label class="fs-list__sublabel">
                    <span v-if="sub.required" class="fs-req">*</span>{{ sub.label || sub.key }}
                  </label>
                  <select
                    v-if="sub.type === 'select' && Array.isArray(sub.initOptions)"
                    class="fs-list__subselect"
                    :value="getListSubValue(row, sub)"
                    :disabled="isDisabled"
                    @change="onUpdateListCell(rowIdx, sub, ($event.target as HTMLSelectElement).value)"
                  >
                    <option value="">{{ sub.placeholder || msg.selectPlaceholder }}</option>
                    <option
                      v-for="opt in sub.initOptions"
                      :key="String(opt.code)"
                      :value="String(opt.code)"
                    >
                      {{ opt.name }}
                    </option>
                  </select>
                  <div v-else-if="sub.type === 'radioGroup' && Array.isArray(sub.initOptions)" class="fs-chips">
                    <button
                      v-for="opt in sub.initOptions"
                      :key="String(opt.code)"
                      type="button"
                      class="fs-chip fs-chip--sm"
                      :class="{ 'is-active': getListSubValue(row, sub) === String(opt.code) }"
                      :disabled="isDisabled"
                      @click="onUpdateListCell(rowIdx, sub, String(opt.code))"
                    >
                      {{ opt.name }}
                    </button>
                  </div>
                  <button
                    v-else-if="sub.type === 'switch'"
                    type="button"
                    class="fs-switch"
                    :class="{ 'is-on': Boolean(row?.[sub.key]) }"
                    :disabled="isDisabled"
                    @click="onUpdateListCell(rowIdx, sub, row?.[sub.key] ? '' : '1')"
                  >
                    <span class="fs-switch__thumb" />
                  </button>
                  <input
                    v-else-if="sub.type === 'date'"
                    class="fs-list__subinput"
                    type="date"
                    :value="getListSubValue(row, sub)"
                    :disabled="isDisabled"
                    @input="onUpdateListCell(rowIdx, sub, ($event.target as HTMLInputElement).value)"
                  />
                  <input
                    v-else
                    class="fs-list__subinput"
                    :value="getListSubValue(row, sub)"
                    :type="sub.type === 'phone' ? 'tel' : 'text'"
                    :inputmode="sub.type === 'phone' ? 'numeric' : sub.type === 'number' ? 'decimal' : 'text'"
                    :maxlength="sub.props?.maxlength"
                    :placeholder="sub.placeholder || msg.inputPlaceholder"
                    :disabled="isDisabled"
                    @input="onUpdateListCell(rowIdx, sub, ($event.target as HTMLInputElement).value)"
                  />
                  <p
                    v-if="listValidation.rowErrors[rowIdx]?.[sub.key]"
                    class="fs-list__suberr"
                    data-testid="modern-list-suberr"
                  >
                    {{ listValidation.rowErrors[rowIdx][sub.key] }}
                  </p>
                </div>
              </div>
            </div>
            <button
              v-if="canAddListRow"
              type="button"
              class="fs-list__add"
              data-testid="modern-list-add-btn"
              @click="onAddListRow"
            >
              {{ listMeta.addButtonText || msg.listAddDefault }}
            </button>
          </div>
        </template>

        <!-- 3k. Fallback -->
        <template v-else>
          <div class="fs-trigger-box">
            <span class="fs-trigger-val is-placeholder">
              {{ field?.showValue || field?.value || msg.fallbackControl(item.type) }}
            </span>
          </div>
        </template>
      </div>
    </div>

    <!-- 统一三层反馈槽：报错 / 软提示 / 帮助说明互不覆盖（只读审阅态隐藏） -->
    <div v-if="!isReadonlyMode && (feedbackMsg || userHelp)" class="fs-feedback" :class="{ 'is-inline': !isTopLayout && !taskMeta && resolved.controlId !== 'agreement-control' }">
      <p v-if="feedbackMsg" class="fs-msg" :class="`is-${status}`">
        <span class="fs-msg__dot" />{{ feedbackMsg }}
      </p>
      <p v-if="userHelp" class="fs-help">{{ userHelp }}</p>
    </div>
  </div>
</template>

<style scoped>
.fs-field {
  position: relative;
  padding: var(--fs-field-py, 14px) 16px;
  transition: background-color 0.15s ease;
}
.fs-field:not([data-last-item='1'])::after {
  content: '';
  position: absolute;
  left: 16px;
  right: 16px;
  bottom: 0;
  height: 1px;
  background: var(--fs-divider, rgba(15, 23, 42, 0.07));
}
.fs-field.is-disabled {
  opacity: 0.62;
}
.fs-field.is-focused[data-modern-skin='fin-minimal'] {
  background: rgba(15, 82, 186, 0.025);
}

/* Skin B: Clean Outline (shadcn / Stripe Elements) */
.fs-field[data-modern-skin='clean-outline'] {
  padding: var(--fs-field-py, 10px) 14px;
}
.fs-field[data-modern-skin='clean-outline']::after {
  display: none;
}

.fs-row {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.fs-field--inline .fs-row {
  flex-direction: row;
  align-items: center;
  gap: 12px;
}
.fs-label {
  font-size: 13px;
  font-weight: 500;
  line-height: 1.4;
  color: var(--fs-text-sub, #475569);
  display: block;
}
.fs-field--inline .fs-label {
  width: var(--fs-label-width, 108px);
  flex: 0 0 var(--fs-label-width, 108px);
  font-size: 15px;
  color: var(--fs-text, #0f172a);
}
.fs-field[data-modern-skin='bank-card'].fs-field--inline .fs-label {
  font-weight: 500;
}
.fs-req {
  color: var(--fs-error, #dc2626);
  margin-right: 3px;
  font-weight: 600;
}

.fs-control-wrap {
  flex: 1;
  min-width: 0;
}

/* Input & Trigger boxes */
.fs-input-box,
.fs-trigger-box {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 32px;
  background: var(--fs-input-bg, transparent);
  border: 1px solid var(--fs-input-border, transparent);
  border-radius: var(--fs-input-radius, 0px);
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}
.fs-field[data-modern-skin='clean-outline'] .fs-input-box,
.fs-field[data-modern-skin='clean-outline'] .fs-trigger-box {
  min-height: 40px;
  padding: 0 11px;
}
.fs-field[data-modern-skin='clean-outline'] .fs-input-box--area {
  padding: 8px 11px;
  flex-direction: column;
  align-items: stretch;
}
.fs-field[data-modern-skin='clean-outline'].is-focused .fs-input-box {
  border-color: var(--fs-brand, #2563eb);
  box-shadow: 0 0 0 3px var(--fs-brand-ring, rgba(37, 99, 235, 0.15));
}
.fs-field[data-modern-skin='clean-outline'].fs-field--error .fs-input-box,
.fs-field[data-modern-skin='clean-outline'].fs-field--error .fs-trigger-box {
  border-color: var(--fs-error, #dc2626);
}

.fs-input {
  width: 100%;
  min-width: 0;
  border: 0;
  outline: none;
  background: transparent;
  font-size: 16px;
  line-height: 24px;
  color: var(--fs-text, #0f172a);
  padding: 0;
}
.fs-input::placeholder,
.fs-textarea::placeholder {
  color: var(--fs-text-muted, #94a3b8);
}
.fs-field[data-modern-skin='bank-card'].fs-field--inline .fs-input,
.fs-field[data-modern-skin='bank-card'].fs-field--inline .fs-trigger-val {
  text-align: right;
}

.fs-input-box--area {
  flex-direction: column;
  align-items: stretch;
}
.fs-textarea {
  width: 100%;
  border: 0;
  outline: none;
  resize: none;
  background: transparent;
  font-size: 15px;
  line-height: 1.5;
  color: var(--fs-text, #0f172a);
  font-family: inherit;
  padding: 0;
}
.fs-counter {
  font-size: 11px;
  color: var(--fs-text-muted, #94a3b8);
  text-align: right;
}
.fs-clear-btn {
  border: 0;
  width: 18px;
  height: 18px;
  border-radius: 999px;
  background: #e2e8f0;
  color: #64748b;
  font-size: 13px;
  line-height: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  flex-shrink: 0;
}
.fs-fintech-hint {
  margin-top: 4px;
  font-size: 11.5px;
  color: var(--fs-brand, #0f52ba);
  font-weight: 500;
}

.fs-trigger-box {
  cursor: pointer;
}
.fs-trigger-val {
  flex: 1;
  min-width: 0;
  font-size: 16px;
  line-height: 24px;
  color: var(--fs-text, #0f172a);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.fs-trigger-val.is-placeholder {
  color: var(--fs-text-muted, #94a3b8);
}
.fs-chevron {
  font-size: 20px;
  line-height: 1;
  color: var(--fs-text-muted, #94a3b8);
  flex-shrink: 0;
}
.fs-map-pill {
  border: 0;
  border-radius: 999px;
  padding: 3px 10px;
  font-size: 12px;
  font-weight: 500;
  color: var(--fs-brand, #0f52ba);
  background: var(--fs-brand-soft, #eef4ff);
  cursor: pointer;
  flex-shrink: 0;
}

/* Search */
.fs-search-wrap {
  position: relative;
}
.fs-input-box--search {
  background: #f1f5f9;
  border-radius: 9px;
  padding: 4px 10px;
}
.fs-field[data-modern-skin='clean-outline'] .fs-input-box--search {
  background: #ffffff;
}
.fs-search-icon {
  width: 15px;
  height: 15px;
  color: var(--fs-text-muted, #94a3b8);
  flex-shrink: 0;
}
.fs-search-pop {
  position: absolute;
  left: 0;
  right: 0;
  top: calc(100% + 4px);
  z-index: 40;
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  box-shadow: 0 8px 24px rgba(15, 23, 42, 0.12);
  max-height: 200px;
  overflow-y: auto;
}
.fs-search-pop__empty {
  padding: 12px;
  font-size: 12px;
  color: #64748b;
}
.fs-search-pop__item {
  width: 100%;
  text-align: left;
  border: 0;
  border-bottom: 1px solid #f1f5f9;
  background: transparent;
  padding: 10px 12px;
  font-size: 14px;
  color: #0f172a;
  cursor: pointer;
}
.fs-search-pop__item:last-child {
  border-bottom: 0;
}

/* Task row */
.fs-task-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  cursor: pointer;
}
.fs-task-row__left {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}
.fs-task-row__icon {
  width: 34px;
  height: 34px;
  border-radius: 10px;
  background: var(--fs-brand-soft, #eef4ff);
  color: var(--fs-brand, #0f52ba);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.fs-task-row__icon svg {
  width: 17px;
  height: 17px;
}
.fs-task-row__icon.is-done {
  background: var(--fs-success-soft, #ecfdf5);
  color: var(--fs-success, #059669);
}
.fs-task-row__meta {
  min-width: 0;
}
.fs-task-row__label {
  font-size: 15px;
  font-weight: 600;
  color: var(--fs-text, #0f172a);
}
.fs-task-row__sub {
  font-size: 11px;
  color: var(--fs-text-muted, #94a3b8);
  margin-top: 2px;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
}
.fs-task-pill {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 5px 11px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
  background: var(--fs-brand-soft, #eef4ff);
  color: var(--fs-brand, #0f52ba);
  white-space: nowrap;
}
.fs-task-pill.is-done {
  background: var(--fs-success-soft, #ecfdf5);
  color: var(--fs-success, #059669);
}

/* Agreement */
.fs-agree {
  display: flex;
  align-items: flex-start;
  gap: 10px;
}
.fs-agree__check {
  margin-top: 2px;
  width: 20px;
  height: 20px;
  border-radius: 999px;
  border: 1.5px solid #cbd5e1;
  background: #ffffff;
  color: #ffffff;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  cursor: pointer;
  flex-shrink: 0;
}
.fs-agree__check.is-checked {
  border-color: var(--fs-brand, #0f52ba);
  background: var(--fs-brand, #0f52ba);
}
.fs-agree__check svg {
  width: 12px;
  height: 12px;
}
.fs-agree__body {
  flex: 1;
  min-width: 0;
}
.fs-agree__text {
  font-size: 14px;
  line-height: 1.5;
  color: var(--fs-text, #0f172a);
  cursor: pointer;
}
.fs-agree__links {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 4px;
}
.fs-agree__link {
  border: 0;
  background: transparent;
  padding: 0;
  font-size: 13px;
  font-weight: 500;
  color: var(--fs-brand, #0f52ba);
  cursor: pointer;
}
.fs-doc-body {
  padding: 16px;
  font-size: 14px;
  line-height: 1.7;
  color: #334155;
  white-space: pre-wrap;
}

/* VerifyCode / Upload / Slider */
.fs-code-btn {
  border: 0;
  border-radius: 6px;
  padding: 6px 10px;
  font-size: 12px;
  font-weight: 600;
  color: var(--fs-brand, #0f52ba);
  background: var(--fs-brand-soft, #eef4ff);
  cursor: pointer;
  white-space: nowrap;
}
.fs-code-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
.fs-upload-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 4px;
}
.fs-upload-thumb {
  position: relative;
  width: 76px;
  height: 76px;
  border-radius: 10px;
  overflow: hidden;
  border: 1px solid #e2e8f0;
}
.fs-upload-thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.fs-upload-del {
  position: absolute;
  top: 4px;
  right: 4px;
  width: 18px;
  height: 18px;
  border: 0;
  border-radius: 999px;
  background: rgba(15, 23, 42, 0.65);
  color: #ffffff;
  font-size: 12px;
  cursor: pointer;
}
.fs-upload-add {
  width: 76px;
  height: 76px;
  border-radius: 10px;
  border: 1.5px dashed #cbd5e1;
  background: #f8fafc;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  color: #64748b;
  cursor: pointer;
}
.fs-upload-add__plus {
  font-size: 22px;
  line-height: 1;
}
.fs-upload-add__txt {
  font-size: 11px;
}
.fs-slider-row {
  display: flex;
  align-items: center;
  gap: 12px;
}
.fs-slider {
  flex: 1;
  accent-color: var(--fs-brand, #0f52ba);
}
.fs-slider-val {
  min-width: 34px;
  text-align: right;
  font-size: 14px;
  font-weight: 600;
  color: var(--fs-brand, #0f52ba);
}

/* Repeatable List */
.fs-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-top: 4px;
}
.fs-list__empty {
  padding: 14px;
  border-radius: 10px;
  background: #f8fafc;
  color: var(--fs-text-muted, #94a3b8);
  font-size: 13px;
  text-align: center;
}
.fs-list__card {
  border-radius: 12px;
  border: 1px solid #e2e8f0;
  background: #f8fafc;
  padding: 10px 12px;
}
.fs-list__card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}
.fs-list__card-title {
  font-size: 12px;
  font-weight: 600;
  color: var(--fs-brand, #0f52ba);
}
.fs-list__del {
  border: 0;
  background: transparent;
  color: var(--fs-error, #dc2626);
  font-size: 12px;
  cursor: pointer;
  padding: 2px 4px;
}
.fs-list__subfields {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.fs-list__subrow {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.fs-list__sublabel {
  font-size: 12px;
  color: var(--fs-text-sub, #475569);
}
.fs-list__subinput,
.fs-list__subselect {
  width: 100%;
  box-sizing: border-box;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  background: #ffffff;
  padding: 7px 10px;
  font-size: 14px;
  color: var(--fs-text, #0f172a);
  outline: none;
}
.fs-list__subinput:focus,
.fs-list__subselect:focus {
  border-color: var(--fs-brand, #0f52ba);
  box-shadow: 0 0 0 2px var(--fs-brand-ring, rgba(15, 82, 186, 0.14));
}
.fs-list__suberr {
  margin: 2px 0 0;
  font-size: 11.5px;
  color: var(--fs-error, #dc2626);
}
.fs-list__add {
  width: 100%;
  border: 1.5px dashed var(--fs-brand, #0f52ba);
  background: var(--fs-brand-soft, #eef4ff);
  color: var(--fs-brand, #0f52ba);
  border-radius: 10px;
  padding: 9px 12px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

/* Custom keyboard badge & signature thumb */
.fs-input.is-custom-kb {
  cursor: pointer;
}
.fs-kb-tag {
  font-size: 10.5px;
  font-weight: 500;
  padding: 2px 6px;
  border-radius: 5px;
  background: var(--fs-brand-soft, #eef4ff);
  color: var(--fs-brand, #0f52ba);
  white-space: nowrap;
  flex-shrink: 0;
}
.fs-task-row__right {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}
.fs-sig-thumb {
  height: 30px;
  max-width: 72px;
  object-fit: contain;
  border-radius: 6px;
  border: 1px solid #e2e8f0;
  background: #ffffff;
  padding: 2px 4px;
}

/* ReadOnly / Review Mode */
.fs-review {
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.fs-review__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.fs-review__label {
  font-size: 12.5px;
  font-weight: 500;
  color: var(--fs-text-sub, #475569);
}
.fs-review__eye {
  border: 0;
  background: var(--fs-brand-soft, #eef4ff);
  color: var(--fs-brand, #0f52ba);
  border-radius: 999px;
  padding: 2px 8px;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
}
.fs-review__val {
  font-size: 15.5px;
  font-weight: 500;
  color: var(--fs-text, #0f172a);
  line-height: 1.45;
  word-break: break-all;
}
.fs-review__val.is-empty,
.fs-review__empty {
  color: var(--fs-text-muted, #94a3b8);
  font-weight: 400;
  font-size: 14px;
}
.fs-review__val-row {
  display: flex;
  align-items: center;
  gap: 8px;
}
.fs-review__list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 2px;
}
.fs-review__subcard {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 8px 10px;
}
.fs-review__subhead {
  font-size: 11.5px;
  font-weight: 600;
  color: var(--fs-brand, #0f52ba);
  margin-bottom: 4px;
}
.fs-review__subline {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  font-size: 13px;
  padding: 2px 0;
}
.fs-review__subk {
  color: #64748b;
}
.fs-review__subv {
  color: #0f172a;
  font-weight: 500;
}

/* Affix, DateRange, Lightbox, FileUpload, Switch, Chips, Stepper, Rate */
.fs-affix {
  font-size: 14px;
  font-weight: 500;
  color: var(--fs-text-sub, #475569);
  white-space: nowrap;
  flex-shrink: 0;
}
.fs-daterange {
  display: flex;
  align-items: center;
  gap: 6px;
}
.fs-daterange__btn {
  flex: 1;
  min-width: 0;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  background: #f8fafc;
  padding: 7px 8px;
  font-size: 13.5px;
  color: var(--fs-text, #0f172a);
  cursor: pointer;
  text-align: center;
}
.fs-daterange__btn .is-placeholder {
  color: var(--fs-text-muted, #94a3b8);
}
.fs-daterange__sep {
  font-size: 12px;
  color: #64748b;
}
.fs-longterm-btn {
  border: 1px solid #cbd5e1;
  background: #ffffff;
  color: #475569;
  border-radius: 7px;
  padding: 5px 9px;
  font-size: 12px;
  cursor: pointer;
  white-space: nowrap;
}
.fs-longterm-btn.is-active {
  border-color: var(--fs-brand, #0f52ba);
  background: var(--fs-brand-soft, #eef4ff);
  color: var(--fs-brand, #0f52ba);
  font-weight: 600;
}
.fs-date-bounds {
  padding: 8px 16px 0;
  font-size: 11.5px;
  color: #64748b;
  text-align: center;
}
.fs-lightbox {
  position: fixed;
  inset: 0;
  z-index: 3000;
  background: rgba(15, 23, 42, 0.86);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
}
.fs-lightbox img {
  max-width: 100%;
  max-height: 88vh;
  border-radius: 10px;
}
.fs-files {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 4px;
}
.fs-file-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 10px;
  border-radius: 8px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  font-size: 13px;
}
.fs-file-row__name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: #0f172a;
}
.fs-file-add {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 9px 12px;
  border-radius: 9px;
  border: 1.5px dashed #cbd5e1;
  background: #f8fafc;
  color: var(--fs-brand, #0f52ba);
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
}
.fs-switch-row {
  display: flex;
  align-items: center;
  gap: 10px;
}
.fs-switch {
  width: 44px;
  height: 26px;
  border-radius: 999px;
  border: 0;
  padding: 2px;
  background: #cbd5e1;
  position: relative;
  cursor: pointer;
  transition: background-color 0.16s ease;
}
.fs-switch.is-on {
  background: var(--fs-brand, #0f52ba);
}
.fs-switch__thumb {
  display: block;
  width: 22px;
  height: 22px;
  border-radius: 999px;
  background: #ffffff;
  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.25);
  transition: transform 0.16s ease;
}
.fs-switch.is-on .fs-switch__thumb {
  transform: translateX(18px);
}
.fs-switch__txt {
  font-size: 13px;
  color: var(--fs-text-sub, #475569);
}
.fs-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 2px;
}
.fs-chip {
  border: 1px solid #cbd5e1;
  background: #ffffff;
  color: #334155;
  border-radius: 9px;
  padding: 7px 13px;
  font-size: 13.5px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.fs-chip--sm {
  padding: 4px 10px;
  font-size: 12px;
}
.fs-chip.is-active {
  border-color: var(--fs-brand, #0f52ba);
  background: var(--fs-brand-soft, #eef4ff);
  color: var(--fs-brand, #0f52ba);
  font-weight: 600;
}
.fs-chip:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
.fs-chip__chk {
  font-size: 12px;
  font-weight: 700;
}
.fs-stepper-ctrl {
  display: inline-flex;
  align-items: center;
  border: 1px solid #cbd5e1;
  border-radius: 9px;
  overflow: hidden;
  background: #ffffff;
}
.fs-stepper-btn {
  width: 34px;
  height: 32px;
  border: 0;
  background: #f8fafc;
  color: #0f172a;
  font-size: 18px;
  cursor: pointer;
}
.fs-stepper-btn:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}
.fs-stepper-num {
  min-width: 46px;
  padding: 0 10px;
  white-space: nowrap;
  text-align: center;
  font-size: 15px;
  font-weight: 600;
  color: var(--fs-text, #0f172a);
}
.fs-rate {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.fs-rate-star {
  border: 0;
  background: transparent;
  padding: 0 2px;
  font-size: 24px;
  color: #cbd5e1;
  cursor: pointer;
  line-height: 1;
}
.fs-rate-star.is-on {
  color: #f59e0b;
}
.fs-rate-txt {
  margin-left: 6px;
  font-size: 13px;
  color: var(--fs-text-sub, #475569);
  font-weight: 600;
}

/* Feedback hierarchy */
.fs-feedback {
  margin-top: 6px;
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.fs-feedback.is-inline {
  padding-left: calc(var(--fs-label-width, 108px) + 12px);
}
.fs-msg {
  margin: 0;
  font-size: 12px;
  line-height: 1.4;
  display: flex;
  align-items: center;
  gap: 5px;
}
.fs-msg__dot {
  width: 5px;
  height: 5px;
  border-radius: 999px;
  background: currentColor;
  flex-shrink: 0;
}
.fs-msg.is-error {
  color: var(--fs-error, #dc2626);
}
.fs-msg.is-warning {
  color: var(--fs-warning, #d97706);
}
.fs-help {
  margin: 0;
  font-size: 12px;
  line-height: 1.4;
  color: var(--fs-text-muted, #94a3b8);
}

/* Sheet options / Cascader / Date */
.fs-sheet-empty {
  padding: 28px 16px;
  text-align: center;
  font-size: 13px;
  color: #94a3b8;
}
.fs-sheet-empty.is-err {
  color: #dc2626;
}
.fs-opt-list {
  display: flex;
  flex-direction: column;
}
.fs-opt-item {
  width: 100%;
  border: 0;
  border-bottom: 1px solid #f1f5f9;
  background: transparent;
  padding: 14px 18px;
  font-size: 15px;
  color: #0f172a;
  display: flex;
  align-items: center;
  justify-content: space-between;
  cursor: pointer;
  text-align: left;
}
.fs-opt-item.is-active {
  color: #0f52ba;
  font-weight: 600;
  background: #f8fbff;
}
.fs-opt-check {
  color: #0f52ba;
  font-weight: 700;
}
.fs-cascader-tabs {
  display: flex;
  gap: 14px;
  padding: 10px 18px;
  border-bottom: 1px solid #f1f5f9;
  overflow-x: auto;
}
.fs-ctab {
  border: 0;
  background: transparent;
  padding: 4px 0;
  font-size: 14px;
  color: #64748b;
  border-bottom: 2px solid transparent;
  white-space: nowrap;
  cursor: pointer;
}
.fs-ctab.is-active {
  color: #0f52ba;
  font-weight: 600;
  border-bottom-color: #0f52ba;
}
.fs-date-cols {
  display: flex;
  height: 240px;
}
.fs-date-col {
  flex: 1;
  display: flex;
  flex-direction: column;
  border-right: 1px solid #f1f5f9;
}
.fs-date-col:last-child {
  border-right: 0;
}
.fs-date-col__head {
  text-align: center;
  font-size: 11px;
  color: #94a3b8;
  padding: 6px 0;
  background: #f8fafc;
}
.fs-date-col__list {
  flex: 1;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
}
.fs-date-opt {
  border: 0;
  background: transparent;
  padding: 9px 6px;
  font-size: 14px;
  color: #334155;
  cursor: pointer;
}
.fs-date-opt.is-active {
  background: #eef4ff;
  color: #0f52ba;
  font-weight: 600;
}
.fs-field.is-locate-pulse {
  animation: fsLocatePulse 1.15s ease-out;
  border-radius: 10px;
}
@keyframes fsLocatePulse {
  0% {
    background-color: rgba(220, 38, 38, 0.14);
    box-shadow: 0 0 0 2px rgba(220, 38, 38, 0.45);
  }
  60% {
    background-color: rgba(220, 38, 38, 0.06);
    box-shadow: 0 0 0 3px rgba(220, 38, 38, 0.18);
  }
  100% {
    background-color: transparent;
    box-shadow: 0 0 0 0 rgba(220, 38, 38, 0);
  }
}
</style>
