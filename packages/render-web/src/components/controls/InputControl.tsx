import React, { useState, useEffect } from 'react'
import {
  formatWebInputDisplay,
  resolveWebKeyboardKind,
  sanitizeWebInput,
  stripWebDisplayFormatting,
} from '../../inputExperience'
import { useWebMessages } from '../../i18n'

interface ControlProps {
  item: any
  field?: { value?: any; disabled?: boolean }
  onChange?: (value: any, eventType?: string) => void
  onFocus?: () => void
  onBlur?: () => void
}

/**
 * 输入型控件 — input / textarea / number / idcard / phone / bankCard / date
 * 移动 WebView 规避 HTML type="number" 导致的 maxlength 失效与非法字符问题，
 * 统一走 type="text"|"tel"|"date" + inputMode + 实时防呆清洗；展示态分段不污染原值。
 */
export default function InputControl({ item, field, onChange, onFocus, onBlur }: ControlProps) {
  const msg = useWebMessages()
  const [val, setVal] = useState('')
  const [focused, setFocused] = useState(false)

  useEffect(() => {
    const v = field && field.value
    if (v == null || v === '') setVal('')
    else setVal(String(v))
  }, [field && field.value])

  const isTextarea = item.type === 'textarea'
  const keyboardType = String(item.props?.keyboardType || '').toLowerCase()
  const keyboardKind = resolveWebKeyboardKind(item)
  const inputType =
    item.type === 'phone'
      ? 'tel'
      : item.type === 'date'
        ? 'date'
        : 'text'
  const inputMode: React.HTMLAttributes<HTMLInputElement>['inputMode'] =
    keyboardKind === 'digit'
      ? 'decimal'
      : keyboardKind === 'number'
        ? item.type === 'phone'
          ? 'tel'
          : 'numeric'
        : undefined
  const maxLen = (item.props && item.props.maxlength) || -1
  const decimalPlaces = typeof item.props?.decimalPlaces === 'number' ? item.props.decimalPlaces : 2
  const disabled = !!(field && field.disabled) || !!item.disabled
  const readonly = !!item.readonly
  const clearable = !isTextarea && item.props?.clearable !== false && !disabled && !readonly
  const placeholder = item.placeholder || msg.inputPlaceholder(item.label)
  const prefixText = item.props?.prefix ? String(item.props.prefix) : ''
  const suffixText = item.props?.suffix
    ? String(item.props.suffix)
    : item.props?.unit
      ? String(item.props.unit)
      : ''

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    if (readonly || disabled) return
    const raw = e.currentTarget.value
    const value = isTextarea
      ? raw
      : sanitizeWebInput(stripWebDisplayFormatting(raw, keyboardKind), keyboardKind, {
          maxlength: maxLen > 0 ? maxLen : undefined,
          decimalPlaces,
        })
    // 同步保存纯净输入草稿，避免等待父层回写时，旧受控值打断中文输入法的组合输入。
    setVal(value)
    onChange?.(value, 'change')
  }

  const displayVal = !isTextarea && !focused ? formatWebInputDisplay(val, item) : val

  const baseStyle: React.CSSProperties = {
    width: '100%',
    boxSizing: 'border-box',
    border: 'none',
    outline: 'none',
    background: 'transparent',
    color: 'var(--fs-control-color, var(--td-text-color-primary, rgba(0, 0, 0, 0.9)))',
    fontSize: 'var(--fs-control-font-size, var(--td-font-size-body-large, 16px))',
    lineHeight: '24px',
    padding: 0,
    minHeight: 'var(--fs-control-height, 24px)',
  }

  if (isTextarea) {
    return (
      <textarea
        value={val}
        placeholder={placeholder}
        disabled={disabled}
        readOnly={readonly}
        maxLength={maxLen > 0 ? maxLen : undefined}
        onFocus={() => {
          setFocused(true)
          onFocus?.()
        }}
        onBlur={() => {
          setFocused(false)
          onBlur?.()
        }}
        onChange={handleChange}
        style={{
          ...baseStyle,
          height: 60,
          resize: 'none',
          lineHeight: '24px',
          padding: '2px 0',
          background: disabled ? 'var(--fs-control-disabled-bg, transparent)' : 'transparent',
          color: disabled
            ? 'var(--fs-control-disabled-color, var(--td-text-color-disabled, rgba(0, 0, 0, 0.26)))'
            : 'var(--fs-control-color, var(--td-text-color-primary, rgba(0, 0, 0, 0.9)))',
        }}
      />
    )
  }

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6, width: '100%' }}>
      {prefixText ? (
        <span
          style={{
            flexShrink: 0,
            fontSize: 14,
            fontWeight: 500,
            color: 'var(--td-text-color-secondary, #64748B)',
          }}
        >
          {prefixText}
        </span>
      ) : null}
      <input
        type={inputType}
        inputMode={inputMode}
        data-keyboard-type={keyboardType || undefined}
        data-keyboard-kind={keyboardKind}
        value={displayVal}
        placeholder={placeholder}
        disabled={disabled}
        readOnly={readonly}
        maxLength={focused && maxLen > 0 ? maxLen : undefined}
        onFocus={() => {
          setFocused(true)
          onFocus?.()
        }}
        onBlur={() => {
          setFocused(false)
          onBlur?.()
        }}
        onChange={handleChange}
        style={{
          ...baseStyle,
          flex: 1,
          minWidth: 0,
          background: disabled ? 'var(--fs-control-disabled-bg, transparent)' : 'transparent',
          color: disabled
            ? 'var(--fs-control-disabled-color, var(--td-text-color-disabled, rgba(0, 0, 0, 0.26)))'
            : 'var(--fs-control-color, var(--td-text-color-primary, rgba(0, 0, 0, 0.9)))',
        }}
      />
      {clearable && val.length > 0 && (
        <button
          type="button"
          aria-label={msg.clear}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            setVal('')
            onChange?.('', 'change')
          }}
          style={{
            width: 16,
            height: 16,
            borderRadius: '50%',
            border: 0,
            padding: 0,
            flexShrink: 0,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'var(--td-text-color-placeholder, rgba(0, 0, 0, 0.4))',
            color: '#fff',
            cursor: 'pointer',
          }}
        >
          <svg width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden="true">
            <path
              d="M2.5 2.5L7.5 7.5M7.5 2.5L2.5 7.5"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </svg>
        </button>
      )}
      {suffixText ? (
        <span
          style={{
            flexShrink: 0,
            fontSize: 14,
            fontWeight: 500,
            color: 'var(--td-text-color-secondary, #64748B)',
          }}
        >
          {suffixText}
        </span>
      ) : null}
    </div>
  )
}
