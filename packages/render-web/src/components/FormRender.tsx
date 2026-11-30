import React, { useCallback, useMemo, useState } from 'react'
import type { LabelPosition } from '@agentprismform/render'
import FormGroup from './FormGroup'
import {
  FormWebHostHandlersContext,
  type FormWebHostHandlers,
} from '../hostHandlers'
import {
  FormThemeCssVarsContext,
  tdesignMobileTheme,
  themeToCssVars,
  type FormTheme,
} from '../theme'
import {
  computeWebFormProgress,
  resolveWebModernCssVars,
  resolveWebShowTrustBar,
  type WebFormMode,
  type WebModernSkin,
  type WebModernThemeOverride,
} from '../modernSkin'
import type { WebTelemetryHandler } from '../inputExperience'
import type { WebCustomControlsMap, WebRenderControlFn } from '../customControls'
import {
  FormWebLocaleContext,
  getWebMessages,
  normalizeWebLocale,
  type WebLocale,
} from '../i18n'

interface FormRenderProps {
  schema: { title?: string; description?: string; groups: any[] }
  fields?: Record<string, any>
  onFieldChange?: (payload: {
    key: string
    value: any
    eventType?: string
    extraFields?: Record<string, any>
  }) => void
  selectedKey?: string | null
  onSelect?: (key: string) => void
  footer?: React.ReactNode
  formCore?: any
  /** 宿主注入：uploadFile / sendVerifyCode；未注入不伪造成功调远程 API */
  hostHandlers?: FormWebHostHandlers | null
  /** 表单主题（默认 tdesignMobileTheme，CSS 变量仅作用域于当前表单容器） */
  theme?: FormTheme
  /** 表单顶层标题（优先级高于 schema.title） */
  title?: string
  /** 表单级标签布局：left=横向（标签在左），top=竖向（标签在上）；优先级高于 theme.label.position */
  labelPosition?: LabelPosition
  /** 对齐 TDesign Form.labelAlign（left | top） */
  labelAlign?: LabelPosition
  /** 皮肤扩展包：默认 tdesign（完全向后兼容）；可选 fin-minimal / clean-outline / bank-card */
  skin?: WebModernSkin
  /** 商户级主题覆盖（品牌主色 / 圆角 / 密度 / 信任背书条） */
  themeOverride?: WebModernThemeOverride | null
  /** 长表单交互模式：flat（平铺，默认）/ collapsible（折叠分组）/ step（分步向导） */
  formMode?: WebFormMode
  /** 是否在顶部展示长表单填写进度条与未填必填项定位按钮 */
  showProgressBar?: boolean
  /** 只读审阅与敏感信息脱敏态（Review Mode，默认 false） */
  readOnly?: boolean
  /** 零侵入转化埋点回调（field_focus / field_blur / field_change / field_error / step_change） */
  onTelemetry?: WebTelemetryHandler
  /** 宿主自定义控件映射表：按 item.key → item.type → item.render 优先覆写或扩展新控件类型 */
  customControls?: WebCustomControlsMap
  /** 可选 render-prop 钩子：返回非 undefined 节点时替换该字段控件，返回 undefined 时回退至 customControls/内置控件 */
  renderControl?: WebRenderControlFn
  /** 界面语言：默认 zh-CN，可选 en-US */
  locale?: WebLocale
}

/**
 * form-render-web 顶层渲染容器
 * 直接消费 FormSchema 中的 groups 数组，实时渲染可交互表单。
 * 主题 CSS 变量作用域收口在表单容器根节点，不污染宿主工作台。
 */
export default function FormRender({
  schema,
  fields = {},
  onFieldChange,
  selectedKey,
  onSelect,
  footer,
  formCore,
  hostHandlers = null,
  theme = tdesignMobileTheme,
  title,
  labelPosition,
  labelAlign,
  skin = 'tdesign',
  themeOverride = null,
  formMode = 'flat',
  showProgressBar = false,
  readOnly = false,
  onTelemetry,
  customControls,
  renderControl,
  locale = 'zh-CN',
}: FormRenderProps) {
  const effectiveLocale = normalizeWebLocale(locale)
  const msg = getWebMessages(effectiveLocale)
  const [activeStep, setActiveStep] = useState(0)
  const changeStep = useCallback(
    (nextStep: number, totalSteps: number) => {
      setActiveStep(nextStep)
      onTelemetry?.({
        type: 'step_change',
        timestamp: Date.now(),
        stepIndex: nextStep,
        stepCount: totalSteps,
      })
    },
    [onTelemetry],
  )
  const effectiveLabelPosition: LabelPosition =
    labelAlign || labelPosition || theme.label.position || 'left'
  const effectiveTheme = useMemo(
    () =>
      effectiveLabelPosition === theme.label.position
        ? theme
        : {
            ...theme,
            label: { ...theme.label, position: effectiveLabelPosition },
          },
    [theme, effectiveLabelPosition],
  )
  const baseCssVars = useMemo(() => themeToCssVars(effectiveTheme), [effectiveTheme])
  const modernVars = useMemo(
    () => resolveWebModernCssVars(skin, themeOverride),
    [skin, themeOverride],
  )
  const cssVars = useMemo(
    () => ({ ...baseCssVars, ...modernVars }),
    [baseCssVars, modernVars],
  )
  const showTrustBar = useMemo(
    () => resolveWebShowTrustBar(skin, themeOverride),
    [skin, themeOverride],
  )
  const groups = schema?.groups || []
  const progress = useMemo(
    () => (showProgressBar ? computeWebFormProgress(groups, fields) : null),
    [showProgressBar, groups, fields],
  )
  if (!schema || !schema.groups) return null

  const isStepMode = formMode === 'step' && groups.length > 1
  const safeStep = Math.min(activeStep, Math.max(0, groups.length - 1))
  const visibleGroups = isStepMode ? [groups[safeStep]] : groups

  const resolvedTitle = (title ?? schema.title ?? '').trim()
  const singleGroupSameTitle =
    groups.length === 1 &&
    Boolean(resolvedTitle) &&
    String(groups[0]?.title || '').trim() === resolvedTitle

  return (
    <FormWebLocaleContext.Provider value={effectiveLocale}>
    <FormThemeCssVarsContext.Provider value={cssVars}>
      <FormWebHostHandlersContext.Provider value={hostHandlers}>
        <div
          className="fs-form-render-root"
          data-locale={effectiveLocale}
          data-label-align={effectiveLabelPosition}
          data-modern-skin={skin !== 'tdesign' ? skin : undefined}
          style={{
            ...(cssVars as React.CSSProperties),
            width: '100%',
            maxWidth: 'var(--fs-container-max-width, 375px)',
            background: 'var(--fs-container-bg, var(--td-bg-color-page, #F3F3F3))',
            margin: '0 auto',
            borderRadius: 0,
            overflow: 'visible',
            minHeight: '100%',
            display: 'flex',
            flexDirection: 'column',
            boxSizing: 'border-box',
          }}
        >
          {resolvedTitle ? (
            <div
              data-testid="form-title-header"
              data-title-layout={effectiveLabelPosition === 'top' ? 'vertical' : 'horizontal'}
              style={{
                padding: '16px 16px 4px',
                display: 'flex',
                flexDirection: effectiveLabelPosition === 'top' ? 'column' : 'row',
                alignItems: effectiveLabelPosition === 'top' ? 'flex-start' : 'baseline',
                justifyContent: 'space-between',
                gap: effectiveLabelPosition === 'top' ? 4 : 12,
              }}
            >
              <div
                style={{
                  fontSize: 18,
                  fontWeight: 600,
                  lineHeight: '26px',
                  color: 'var(--td-text-color-primary, rgba(0, 0, 0, 0.9))',
                }}
              >
                {resolvedTitle}
              </div>
              {schema.description ? (
                <div
                  style={{
                    fontSize: 13,
                    lineHeight: '20px',
                    color: 'var(--td-text-color-secondary, rgba(0, 0, 0, 0.6))',
                  }}
                >
                  {schema.description}
                </div>
              ) : null}
            </div>
          ) : null}

          {progress && progress.total > 0 ? (
            <div
              data-testid="web-form-progress"
              style={{ padding: '8px 16px 4px', display: 'flex', flexDirection: 'column', gap: 5 }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  fontSize: 12,
                  color: '#475569',
                }}
              >
                <span>
                  {msg.progressLabel(progress.percent, progress.requiredFilled, progress.requiredTotal)}
                </span>
                {progress.firstMissingRequiredKey ? (
                  <button
                    type="button"
                    onClick={() => {
                      const target = progress.firstMissingRequiredKey!
                      if (isStepMode) {
                        const idx = groups.findIndex((g: any) =>
                          (g.items || []).some((it: any) => it.key === target),
                        )
                        if (idx >= 0) setActiveStep(idx)
                      }
                      if (typeof document !== 'undefined') {
                        const el = document.querySelector(`[data-field-key="${target}"]`)
                        if (el && typeof el.scrollIntoView === 'function') {
                          el.scrollIntoView({ behavior: 'smooth', block: 'center' })
                        }
                      }
                    }}
                    style={{
                      border: 0,
                      borderRadius: 999,
                      padding: '2px 8px',
                      fontSize: 11,
                      fontWeight: 600,
                      background: 'var(--fs-brand-soft, #EEF4FF)',
                      color: 'var(--fs-brand, #0F52BA)',
                      cursor: 'pointer',
                    }}
                  >
                    {msg.jumpToNextRequired}
                  </button>
                ) : null}
              </div>
              <div
                style={{
                  height: 5,
                  borderRadius: 999,
                  background: '#E2E8F0',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    width: `${progress.percent}%`,
                    height: '100%',
                    background: 'var(--fs-brand, #0F52BA)',
                    transition: 'width 0.2s ease',
                  }}
                />
              </div>
            </div>
          ) : null}

          {isStepMode ? (
            <div
              data-testid="web-step-tabs"
              style={{
                display: 'flex',
                gap: 6,
                padding: '8px 16px 4px',
                overflowX: 'auto',
              }}
            >
              {groups.map((grp: any, idx: number) => (
                <button
                  key={grp.key || idx}
                  type="button"
                  onClick={() => changeStep(idx, groups.length)}
                  style={{
                    border: `1px solid ${safeStep === idx ? 'var(--fs-brand, #0F52BA)' : '#E2E8F0'}`,
                    background: safeStep === idx ? 'var(--fs-brand, #0F52BA)' : '#FFFFFF',
                    color: safeStep === idx ? '#FFFFFF' : '#475569',
                    borderRadius: 999,
                    padding: '4px 10px',
                    fontSize: 12,
                    fontWeight: safeStep === idx ? 600 : 400,
                    whiteSpace: 'nowrap',
                    cursor: 'pointer',
                  }}
                >
                  {idx + 1}. {grp.title || msg.stepFallback(idx + 1)}
                </button>
              ))}
            </div>
          ) : null}

          <div style={{ flex: 1, paddingTop: 4, paddingBottom: 12 }}>
            {visibleGroups.map((group: any, gi: number) => (
              <FormGroup
                key={group.key || gi}
                group={singleGroupSameTitle ? { ...group, title: '' } : group}
                fields={fields}
                onFieldChange={onFieldChange}
                selectedKey={selectedKey}
                onSelect={onSelect}
                themeLabelPosition={effectiveLabelPosition}
                formCore={formCore}
                skin={skin}
                collapsible={formMode === 'collapsible'}
                showTrustBar={showTrustBar && gi === 0}
                readOnly={readOnly}
                onTelemetry={onTelemetry}
                customControls={customControls}
                renderControl={renderControl}
              />
            ))}
            {isStepMode ? (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '4px 16px 8px',
                }}
              >
                <button
                  type="button"
                  disabled={safeStep <= 0}
                  onClick={() => changeStep(Math.max(0, safeStep - 1), groups.length)}
                  style={{
                    border: '1px solid #CBD5E1',
                    background: '#FFFFFF',
                    color: '#334155',
                    borderRadius: 8,
                    padding: '6px 14px',
                    fontSize: 12,
                    cursor: safeStep <= 0 ? 'not-allowed' : 'pointer',
                    opacity: safeStep <= 0 ? 0.45 : 1,
                  }}
                >
                  {msg.prevStep}
                </button>
                <span style={{ fontSize: 12, color: '#64748B' }}>
                  {safeStep + 1} / {groups.length}
                </span>
                <button
                  type="button"
                  disabled={safeStep >= groups.length - 1}
                  onClick={() => changeStep(Math.min(groups.length - 1, safeStep + 1), groups.length)}
                  style={{
                    border: '1px solid var(--fs-brand, #0F52BA)',
                    background: 'var(--fs-brand, #0F52BA)',
                    color: '#FFFFFF',
                    borderRadius: 8,
                    padding: '6px 14px',
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: safeStep >= groups.length - 1 ? 'not-allowed' : 'pointer',
                    opacity: safeStep >= groups.length - 1 ? 0.45 : 1,
                  }}
                >
                  {msg.nextStep}
                </button>
              </div>
            ) : null}
          </div>
          {footer}
        </div>
      </FormWebHostHandlersContext.Provider>
    </FormThemeCssVarsContext.Provider>
    </FormWebLocaleContext.Provider>
  )
}

/**
 * useFormRender — 简易状态桥接
 * 返回 fields 对象和 onFieldChange，供使用者绑定到 FormRender。
 */
export function useFormRender() {
  const [fields, setFields] = useState<Record<string, any>>({})

  const onFieldChange = useCallback((payload: { key: string; value: any; eventType?: string }) => {
    setFields((prev) => ({
      ...prev,
      [payload.key]: { ...(prev[payload.key] || {}), value: payload.value },
    }))
  }, [])

  const setFieldState = useCallback((key: string, state: any) => {
    setFields((prev) => ({
      ...prev,
      [key]: { ...(prev[key] || {}), ...state },
    }))
  }, [])

  return { fields, onFieldChange, setFieldState }
}
