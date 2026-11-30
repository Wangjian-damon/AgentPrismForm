import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react'
import { FormCore, type FormSchema, type StorageAdapter } from '@agentprismform/core'
import FormRender from './FormRender'
import type { FormWebHostHandlers } from '../hostHandlers'
import type { WebCustomControlsMap, WebRenderControlFn } from '../customControls'
import type { WebFormMode, WebModernSkin, WebModernThemeOverride } from '../modernSkin'
import type { WebTelemetryHandler } from '../inputExperience'
import { getWebMessages, normalizeWebLocale, type WebLocale } from '../i18n'

export interface PrismFormThemeConfig {
  skin?: WebModernSkin
  override?: WebModernThemeOverride | null
  formMode?: WebFormMode
  showProgressBar?: boolean
  readOnly?: boolean
  submitText?: string
  locale?: WebLocale
}

export interface PrismFormBundle {
  schema: FormSchema
  themeConfig?: PrismFormThemeConfig | null
}

export interface PrismFormHandle {
  validate: () => boolean
  getValues: () => Record<string, any>
  setValue: (key: string, value: any, options?: { skipVerify?: boolean; eventType?: string }) => void
  reset: (nextInitialValues?: Record<string, any>) => Promise<void>
  getCore: () => FormCore | null
}

export interface PrismFormProps {
  /** Raw FormSchema (optional if `bundle` is provided) */
  schema?: FormSchema | null
  /** Finalized form.bundle.json ({ schema, themeConfig }) from release-export / scaffold-host */
  bundle?: PrismFormBundle | null
  /** Optional ThemeConfigJson overrides */
  themeConfig?: PrismFormThemeConfig | null
  /** Initial values passed into FormCore.init() */
  initialValues?: Record<string, any>
  /** Visual skin: 'fin-minimal' | 'clean-outline' | 'bank-card' | 'tdesign' */
  skin?: WebModernSkin
  /** Brand color / radius / density / trust bar overrides */
  themeOverride?: WebModernThemeOverride | null
  /** Layout mode: 'flat' | 'collapsible' | 'step' */
  formMode?: WebFormMode
  /** Show top progress bar & jump-to-next-required button */
  showProgressBar?: boolean
  /** Review Mode (read-only + sensitive field masking) */
  readOnly?: boolean
  /** UI language: 'zh-CN' | 'en-US' */
  locale?: WebLocale
  /** Business handlers (sendVerifyCode / uploadFile / launchTask / loadSelectOptions) */
  hostHandlers?: FormWebHostHandlers | null
  /** Partial widget override or custom control registry */
  customControls?: WebCustomControlsMap
  /** Optional render-prop hook for custom field rendering */
  renderControl?: WebRenderControlFn
  /** Optional telemetry callback */
  onTelemetry?: WebTelemetryHandler
  /** Optional custom StorageAdapter (defaults to in-memory Map) */
  storageAdapter?: StorageAdapter
  /** Submit button label override */
  submitText?: string
  /** Whether to render the built-in submit button (default true) */
  showSubmit?: boolean
  /** External submitting state override */
  submitting?: boolean
  /** Max container width (default 680) */
  maxWidth?: number | string
  /** Optional custom footer replacing the built-in submit button */
  footer?: React.ReactNode
  /** Called with validated payload on submit */
  onSubmit?: (data: Record<string, any>) => void | Promise<void>
  /** Called whenever field values change */
  onChange?: (payload: { values: Record<string, any>; fields: Record<string, any> }) => void
  /** Called when submit validation fails */
  onValidateError?: (payload: { firstErrorKey: string | null; errors: Record<string, string> }) => void
}

function createMemoryStorage(): StorageAdapter {
  const mem = new Map<string, any>()
  return {
    get: (k: string) => mem.get(k),
    set: (k: string, v: any) => mem.set(k, v),
    remove: (k: string) => mem.delete(k),
  }
}

/**
 * 开箱即用的 React 18 高层表单门面组件（<PrismForm>）：
 * 自动接管 FormCore 生命周期、单字段失焦校验、条件联动、双语切换、校验滚屏定位与提交。
 */
const PrismForm = forwardRef<PrismFormHandle, PrismFormProps>(function PrismForm(
  {
    schema = null,
    bundle = null,
    themeConfig = null,
    initialValues,
    skin,
    themeOverride,
    formMode,
    showProgressBar,
    readOnly,
    locale,
    hostHandlers = null,
    customControls,
    renderControl,
    onTelemetry,
    storageAdapter,
    submitText,
    showSubmit = true,
    submitting: externalSubmitting,
    maxWidth = 680,
    footer,
    onSubmit,
    onChange,
    onValidateError,
  },
  ref,
) {
  const resolvedSchema = schema || bundle?.schema || null
  const mergedTheme = useMemo<PrismFormThemeConfig>(
    () => ({ ...(bundle?.themeConfig || {}), ...(themeConfig || {}) }),
    [bundle?.themeConfig, themeConfig],
  )

  const effectiveSkin: WebModernSkin = skin || mergedTheme.skin || 'fin-minimal'
  const effectiveOverride = themeOverride ?? mergedTheme.override ?? null
  const effectiveFormMode: WebFormMode = formMode || mergedTheme.formMode || 'flat'
  const effectiveShowProgress =
    typeof showProgressBar === 'boolean'
      ? showProgressBar
      : typeof mergedTheme.showProgressBar === 'boolean'
        ? mergedTheme.showProgressBar
        : true
  const effectiveReadOnly =
    typeof readOnly === 'boolean' ? readOnly : Boolean(mergedTheme.readOnly)
  const effectiveLocale = normalizeWebLocale(locale || mergedTheme.locale || 'zh-CN')
  const msg = getWebMessages(effectiveLocale)

  const rootRef = useRef<HTMLDivElement | null>(null)
  const coreRef = useRef<FormCore | null>(null)
  const onChangeRef = useRef(onChange)
  onChangeRef.current = onChange
  const [fields, setFields] = useState<Record<string, any>>({})
  const [internalSubmitting, setInternalSubmitting] = useState(false)

  const syncFromCore = useCallback((c: FormCore | null, notify = false) => {
    if (!c) {
      setFields({})
      return
    }
    const next: Record<string, any> = {}
    for (const k of Object.keys(c.fields)) next[k] = { ...c.fields[k] }
    setFields(next)
    if (notify && onChangeRef.current) {
      onChangeRef.current({ values: c.collectFormData({ skipVerify: true }), fields: next })
    }
  }, [])

  const mountCore = useCallback(
    async (targetSchema: FormSchema | null, initVals?: Record<string, any>) => {
      if (!targetSchema) {
        coreRef.current = null
        setFields({})
        return
      }
      const cloned = JSON.parse(JSON.stringify(targetSchema)) as FormSchema
      const c = new FormCore(cloned, storageAdapter || createMemoryStorage())
      coreRef.current = c
      await c.init(initVals ? { ...initVals } : {})
      syncFromCore(c, false)
    },
    [storageAdapter, syncFromCore],
  )

  useEffect(() => {
    let active = true
    let boundCore: FormCore | null = null
    const handleAfterChange = () => {
      if (active && boundCore) syncFromCore(boundCore, true)
    }

    if (!resolvedSchema) {
      coreRef.current = null
      setFields({})
      return undefined
    }

    const cloned = JSON.parse(JSON.stringify(resolvedSchema)) as FormSchema
    const c = new FormCore(cloned, storageAdapter || createMemoryStorage())
    boundCore = c
    coreRef.current = c
    c.init(initialValues ? { ...initialValues } : {}).then(() => {
      if (!active) return
      c.on('afterChange', handleAfterChange)
      syncFromCore(c, false)
    })

    return () => {
      active = false
      c.off('afterChange', handleAfterChange)
    }
  }, [resolvedSchema, storageAdapter, syncFromCore])

  const collectErrors = useCallback(
    (c: FormCore): { firstErrorKey: string | null; errors: Record<string, string> } => {
      const errors: Record<string, string> = {}
      let firstErrorKey: string | null = null
      for (const grp of resolvedSchema?.groups || []) {
        for (const item of (grp as any).items || []) {
          const err = c.fields[item.key]?.errMsg
          if (err) {
            errors[item.key] = String(err)
            if (!firstErrorKey) firstErrorKey = item.key
          }
        }
      }
      return { firstErrorKey, errors }
    },
    [resolvedSchema],
  )

  const scrollToError = useCallback((key: string | null) => {
    if (typeof document === 'undefined') return
    const scope = rootRef.current || document
    const el =
      (key ? (scope.querySelector(`[data-field-key="${key}"]`) as HTMLElement | null) : null) ||
      (scope.querySelector('[data-has-error="1"]') as HTMLElement | null)
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
    const input = el?.querySelector('input, textarea, select') as HTMLElement | null
    input?.focus?.({ preventScroll: true })
  }, [])

  const validate = useCallback((): boolean => {
    const c = coreRef.current
    if (!c) return false
    let ok = c.validateAll()
    for (const grp of resolvedSchema?.groups || []) {
      for (const item of (grp as any).items || []) {
        const f = c.fields[item.key]
        if (!f || f.visible === false) continue
        if (item.type === 'agreement' && !f.errMsg) {
          const req =
            typeof f.required === 'boolean'
              ? f.required
              : item.required === true ||
                (Array.isArray(item.rules) && item.rules.some((r: any) => r.type === 'required'))
          const checked =
            f.value === true || f.value === '1' || f.value === 1 || f.value === 'true'
          if (req && !checked) {
            const ruleMsg = Array.isArray(item.rules)
              ? item.rules.find((r: any) => r.type === 'required')?.message
              : ''
            const clean = String(item.label || '').trim()
            const fallback =
              effectiveLocale === 'en-US'
                ? clean && /^(I have read|I agree|Agree)/i.test(clean)
                  ? `Please accept "${clean}"`
                  : `Please read and accept ${clean || 'the agreement'}`
                : clean && /^(我已|已)?阅读并同意/.test(clean)
                  ? `请先勾选「${clean}」`
                  : `请先阅读并同意${clean || '相关协议'}`
            f.errMsg = String(ruleMsg || fallback)
            ok = false
          }
        }
      }
    }
    syncFromCore(c, false)
    if (!ok) {
      const errInfo = collectErrors(c)
      onValidateError?.(errInfo)
      scrollToError(errInfo.firstErrorKey)
    }
    return ok
  }, [collectErrors, effectiveLocale, onValidateError, resolvedSchema, scrollToError, syncFromCore])

  const getValues = useCallback((): Record<string, any> => {
    return coreRef.current ? coreRef.current.collectFormData({ skipVerify: true }) : {}
  }, [])

  const setValue = useCallback(
    (key: string, value: any, options?: { skipVerify?: boolean; eventType?: string }) => {
      coreRef.current?.setControlData(key, value, options)
    },
    [],
  )

  const reset = useCallback(
    async (nextInitialValues?: Record<string, any>) => {
      const prev = coreRef.current
      await mountCore(resolvedSchema, nextInitialValues ?? initialValues)
      const nextCore = coreRef.current
      if (nextCore && nextCore !== prev) {
        nextCore.on('afterChange', () => syncFromCore(nextCore, true))
      }
    },
    [initialValues, mountCore, resolvedSchema, syncFromCore],
  )

  useImperativeHandle(
    ref,
    () => ({
      validate,
      getValues,
      setValue,
      reset,
      getCore: () => coreRef.current,
    }),
    [validate, getValues, setValue, reset],
  )

  const handleFieldChange = useCallback(
    ({
      key,
      value,
      eventType,
    }: {
      key: string
      value: any
      eventType?: string
      extraFields?: Record<string, any>
    }) => {
      const c = coreRef.current
      if (!c) return
      const hadError = Boolean(c.fields[key]?.errMsg)
      c.setControlData(key, value, {
        eventType: eventType === 'inputChange' ? undefined : eventType,
        ...(eventType === 'inputChange' && !hadError ? { skipVerify: true } : {}),
      })
    },
    [],
  )

  const isBusy = Boolean(externalSubmitting || internalSubmitting)

  const handleSubmitClick = useCallback(async () => {
    if (isBusy || effectiveReadOnly) return
    if (!validate()) return
    const payload = getValues()
    if (!onSubmit) return
    setInternalSubmitting(true)
    try {
      await onSubmit(payload)
    } finally {
      setInternalSubmitting(false)
    }
  }, [effectiveReadOnly, getValues, isBusy, onSubmit, validate])

  if (!resolvedSchema) return null

  const submitLabel = submitText || mergedTheme.submitText || msg.submitDefault
  const renderedFooter =
    footer !== undefined
      ? footer
      : showSubmit && !effectiveReadOnly
        ? (
            <div style={{ padding: '12px 16px 20px' }}>
              <button
                type="button"
                disabled={isBusy}
                onClick={handleSubmitClick}
                style={{
                  width: '100%',
                  height: 44,
                  border: 0,
                  borderRadius: 10,
                  background: effectiveOverride?.brandColor || 'var(--fs-brand, #0F52BA)',
                  color: '#FFFFFF',
                  fontSize: 15,
                  fontWeight: 600,
                  cursor: isBusy ? 'not-allowed' : 'pointer',
                  opacity: isBusy ? 0.65 : 1,
                }}
              >
                {isBusy ? msg.submitting : submitLabel}
              </button>
            </div>
          )
        : null

  return (
    <div
      ref={rootRef}
      style={{
        width: '100%',
        maxWidth: typeof maxWidth === 'number' ? `${maxWidth}px` : maxWidth,
        margin: '0 auto',
        ['--fs-container-max-width' as any]:
          typeof maxWidth === 'number' ? `${maxWidth}px` : maxWidth,
      }}
    >
      <FormRender
        schema={resolvedSchema as any}
        fields={fields}
        formCore={coreRef.current}
        skin={effectiveSkin}
        themeOverride={effectiveOverride}
        formMode={effectiveFormMode}
        showProgressBar={effectiveShowProgress}
        readOnly={effectiveReadOnly}
        locale={effectiveLocale}
        hostHandlers={hostHandlers}
        customControls={customControls}
        renderControl={renderControl}
        onTelemetry={onTelemetry}
        onFieldChange={handleFieldChange}
        footer={renderedFooter}
      />
    </div>
  )
})

export default PrismForm
