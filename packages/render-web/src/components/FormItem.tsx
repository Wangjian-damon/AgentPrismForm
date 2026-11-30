import React, { useEffect, useRef, useState } from 'react'
import InputControl from './controls/InputControl'
import SelectControl from './controls/SelectControl'
import CascaderControl from './controls/CascaderControl'
import AddressControl from './controls/AddressControl'
import AgreementControl from './controls/AgreementControl'
import ListControl from './controls/ListControl'
import SearchControl from './controls/SearchControl'
import DateControl from './controls/DateControl'
import VerifyCodeControl from './controls/VerifyCodeControl'
import ImageUploadControl from './controls/ImageUploadControl'
import SliderControl from './controls/SliderControl'
import ExtensionControl from './controls/ExtensionControl'
import {
  SwitchControl,
  ChoiceGroupControl,
  FileUploadControl,
  StepperControl,
  RateControl,
} from './controls/UniversalControls'
import { resolveLabelPosition, type LabelPosition } from '@agentprismform/render'
import { resolveWebControlName, type WebControlName } from '../controlMap'
import { resolveWebTaskMeta } from '../taskRouting'
import { useFormWebHostHandlers } from '../hostHandlers'
import {
  resolveWebCustomControl,
  type WebCustomControlProps,
  type WebCustomControlsMap,
  type WebRenderControlFn,
} from '../customControls'
import {
  formatWebReviewValue,
  isWebSensitiveField,
  maskWebSensitiveValue,
  runWebAlgorithmCheck,
  type WebTelemetryHandler,
} from '../inputExperience'
import { useWebLocale, useWebMessages } from '../i18n'

const COMPONENT_REGISTRY: Record<WebControlName, React.ComponentType<any>> = {
  InputControl,
  SelectControl,
  CascaderControl,
  AddressControl,
  SearchControl,
  AgreementControl,
  ListControl,
  DateControl,
  VerifyCodeControl,
  ImageUploadControl,
  FileUploadControl,
  SliderControl,
  SwitchControl,
  ChoiceGroupControl,
  StepperControl,
  RateControl,
  ExtensionControl,
}

const ALWAYS_HIDE_LABEL_TYPES = new Set(['agreement', 'list'])
const AUTO_TOP_WHEN_DEFAULT_LEFT = new Set([
  'textarea',
  'imageUpload',
  'fileUpload',
  'radioGroup',
  'checkboxGroup',
  'dateRange',
])

interface FormItemProps {
  /** 当前字段的配置 */
  item: any
  /** 当前字段的运行时状态 */
  field?: {
    value?: any
    showValue?: string
    disabled?: boolean
    visible?: boolean
    required?: boolean
    errMsg?: string
    warningMsg?: string
  }
  /** 值变更回调 */
  onFieldChange?: (payload: {
    key: string
    value: any
    eventType?: string
    extraFields?: Record<string, any>
  }) => void
  /** 是否最后一项（控制底部边框） */
  isLast?: boolean
  /** 是否选中态（编辑器中高亮用） */
  selected?: boolean
  /** 点击选中回调 */
  onSelect?: (key: string) => void
  /** Theme-level label position fallback when item.labelPosition is unset */
  themeLabelPosition?: LabelPosition
  formCore?: any
  /** 只读审阅与脱敏态（Review Mode） */
  readOnly?: boolean
  /** 零侵入转化埋点回调 */
  onTelemetry?: WebTelemetryHandler
  /** 宿主自定义控件映射表 */
  customControls?: WebCustomControlsMap
  /** 可选 render-prop 钩子 */
  renderControl?: WebRenderControlFn
}

function readThemeLabelPosition(): LabelPosition | null {
  if (typeof document === 'undefined') return null
  const raw = getComputedStyle(document.documentElement)
    .getPropertyValue('--fs-label-position')
    .trim()
  return raw === 'top' || raw === 'left' ? raw : null
}

export default function FormItem({
  item,
  field,
  onFieldChange,
  isLast,
  selected,
  onSelect,
  themeLabelPosition,
  formCore,
  readOnly = false,
  onTelemetry,
  customControls,
  renderControl,
}: FormItemProps) {
  const [revealSensitive, setRevealSensitive] = useState(false)
  const focusStartRef = useRef<number>(0)
  const prevErrRef = useRef<string>('')
  const locale = useWebLocale()
  const msg = useWebMessages()
  const hostHandlers = useFormWebHostHandlers()
  const taskMeta = resolveWebTaskMeta(item)
  const CustomControl = resolveWebCustomControl(customControls, item)
  const Control = taskMeta
    ? COMPONENT_REGISTRY.ExtensionControl
    : COMPONENT_REGISTRY[resolveWebControlName(item.type)]
  const algoCheck = runWebAlgorithmCheck(item, field?.value, locale)
  const rawFieldErr = field?.errMsg || (!algoCheck.valid ? algoCheck.reason || '' : '')
  const effectiveErrMsg =
    locale === 'en-US' && rawFieldErr === '字段不能为空' ? msg.valRequired : rawFieldErr
  const hasError = !!effectiveErrMsg
  const isDisabled = !!(field && field.disabled) || !!item.disabled
  const isRequired =
    typeof field?.required === 'boolean' ? field.required : Boolean(item.required)
  const isVisible =
    typeof field?.visible === 'boolean' ? field.visible : item.visible !== false
  const hideLabel = ALWAYS_HIDE_LABEL_TYPES.has(item.type) || !item.label
  const themePos = themeLabelPosition ?? readThemeLabelPosition()
  const defaultFallback: LabelPosition =
    themePos === 'top'
      ? 'top'
      : AUTO_TOP_WHEN_DEFAULT_LEFT.has(item.type)
        ? 'top'
        : themePos ?? 'left'
  const labelPosition = resolveLabelPosition(item.labelPosition, defaultFallback)
  const isTop = labelPosition === 'top'

  useEffect(() => {
    const nextErr = effectiveErrMsg ? String(effectiveErrMsg) : ''
    if (nextErr && nextErr !== prevErrRef.current) {
      onTelemetry?.({
        type: 'field_error',
        timestamp: Date.now(),
        fieldKey: item.key,
        fieldType: item.type,
        errorMessage: nextErr,
      })
    }
    prevErrRef.current = nextErr
  }, [effectiveErrMsg, item.key, item.type, onTelemetry])

  if (!isVisible) return null

  const handleChange = (
    value: any,
    eventType?: string,
    extraFields?: Record<string, any>,
  ) => {
    onTelemetry?.({
      type: 'field_change',
      timestamp: Date.now(),
      fieldKey: item.key,
      fieldType: item.type,
    })
    if (onFieldChange) {
      onFieldChange({ key: item.key, value, eventType, extraFields })
    }
  }

  const handleFocus = () => {
    focusStartRef.current = Date.now()
    onTelemetry?.({
      type: 'field_focus',
      timestamp: focusStartRef.current,
      fieldKey: item.key,
      fieldType: item.type,
    })
  }

  const handleBlur = () => {
    const durationMs = focusStartRef.current ? Date.now() - focusStartRef.current : 0
    focusStartRef.current = 0
    onTelemetry?.({
      type: 'field_blur',
      timestamp: Date.now(),
      fieldKey: item.key,
      fieldType: item.type,
      durationMs,
    })
  }

  if (readOnly) {
    const sensitive = isWebSensitiveField(item)
    const rawReview = formatWebReviewValue(item, field, locale)
    const displayReview = !rawReview
      ? msg.reviewEmpty
      : sensitive && !revealSensitive
        ? maskWebSensitiveValue(String(field?.value ?? rawReview), item)
        : rawReview

    return (
      <div
        data-field-key={item.key}
        data-testid="web-review-row"
        style={{
          padding: `var(--fs-spacing-item-padding-y, 14px) var(--fs-spacing-item-padding-x, 16px)`,
          borderBottom: isLast ? 'none' : '1px solid var(--td-component-stroke, var(--fs-color-divider, #E7E7E7))',
          display: 'flex',
          flexDirection: 'column',
          gap: 4,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <span style={{ fontSize: 12.5, color: 'var(--fs-label-color, #475569)', fontWeight: 500 }}>
            {item.label || taskMeta?.label || item.key}
          </span>
          {sensitive && rawReview ? (
            <button
              type="button"
              data-testid="web-review-mask-toggle"
              onClick={() => setRevealSensitive((v) => !v)}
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
              {revealSensitive ? msg.reviewHide : msg.reviewReveal}
            </button>
          ) : null}
        </div>
        <div
          style={{
            fontSize: 15,
            fontWeight: rawReview ? 500 : 400,
            color: rawReview ? 'var(--td-text-color-primary, #0F172A)' : '#94A3B8',
            lineHeight: '22px',
            wordBreak: 'break-all',
          }}
        >
          {displayReview}
        </div>
      </div>
    )
  }

  const customCtx: WebCustomControlProps = {
    item,
    field,
    value: field?.value,
    disabled: isDisabled,
    readOnly,
    errMsg: effectiveErrMsg,
    formCore,
    hostHandlers: hostHandlers ?? null,
    onChange: handleChange,
    onFocus: handleFocus,
    onBlur: handleBlur,
  }
  const renderedByFn = renderControl ? renderControl(customCtx) : undefined

  return (
    <div
      data-field-key={item.key}
      data-has-error={hasError ? '1' : undefined}
      data-custom-control={renderedByFn !== undefined || CustomControl ? '1' : undefined}
      data-label-position={labelPosition}
      onClick={() => onSelect && onSelect(item.key)}
      style={{
        display: 'flex',
        flexDirection: isTop ? 'column' : 'row',
        alignItems: isTop ? 'stretch' : 'flex-start',
        padding: `var(--fs-spacing-item-padding-y, 16px) var(--fs-spacing-item-padding-x, 16px)`,
        minHeight: 'var(--fs-spacing-item-min-height, 56px)',
        boxSizing: 'border-box',
        gap: isTop ? 6 : 0,
        borderBottom: isLast ? 'none' : '1px solid var(--td-component-stroke, var(--fs-color-divider, #E7E7E7))',
        background: selected
          ? 'var(--td-brand-color-light, #f2f3ff)'
          : 'transparent',
        cursor: onSelect ? 'pointer' : 'default',
        borderLeft: selected ? '3px solid var(--td-brand-color, var(--fs-color-primary, #0052D9))' : '3px solid transparent',
        transition: 'background 0.15s, border-color 0.15s',
      }}
    >
      {/* 标签 */}
      {!hideLabel && (
        <div style={{
          width: isTop ? '100%' : 'var(--fs-label-width, 96px)',
          flexShrink: 0,
          fontSize: 'var(--fs-label-font-size, var(--td-font-size-body-large, 16px))',
          color: isDisabled
            ? 'var(--td-text-color-disabled, rgba(0, 0, 0, 0.26))'
            : 'var(--fs-label-color, var(--td-text-color-primary, rgba(0, 0, 0, 0.9)))',
          textAlign: 'left',
          lineHeight: '24px',
          paddingRight: isTop ? 0 : 12,
          marginBottom: isTop ? 2 : 0,
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: isTop ? 'normal' : 'nowrap',
        }}>
          {isRequired && <span style={{ color: 'var(--fs-label-required-color, var(--td-error-color, #D54941))', marginRight: 2 }}>*</span>}
          {item.label}
        </div>
      )}

      {/* 控件 */}
      <div style={{ flex: 1, minWidth: 0, width: isTop ? '100%' : undefined }}>
        {renderedByFn !== undefined ? (
          renderedByFn
        ) : CustomControl ? (
          <CustomControl {...customCtx} />
        ) : (
          <Control
            item={item}
            field={field}
            onChange={handleChange}
            onFocus={handleFocus}
            onBlur={handleBlur}
            formCore={formCore}
          />
        )}
        {hasError && (
          <div style={{ fontSize: 'var(--td-font-size-body-small, 12px)', color: 'var(--td-error-color, var(--fs-color-error, #D54941))', marginTop: 4, lineHeight: '20px' }}>
            {effectiveErrMsg}
          </div>
        )}
        {!hasError && field?.warningMsg && (
          <div style={{ fontSize: 'var(--td-font-size-body-small, 12px)', color: 'var(--td-warning-color, #ED7B2F)', marginTop: 4, lineHeight: '20px' }}>
            {field.warningMsg}
          </div>
        )}
        {item.help && !hasError && (
          <div style={{ fontSize: 'var(--td-font-size-body-small, 12px)', color: 'var(--td-text-color-secondary, rgba(0, 0, 0, 0.6))', marginTop: 4, lineHeight: '20px' }}>
            {item.help}
          </div>
        )}
      </div>
    </div>
  )
}
