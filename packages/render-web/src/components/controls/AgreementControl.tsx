import React, { useState } from 'react'
import {
  isWebAgreementChecked,
  resolveWebAgreementConfig,
  type WebAgreementDocItem,
} from '../../agreementHelpers'

interface ControlProps {
  item: any
  field?: { value?: any; disabled?: boolean }
  onChange?: (value: any, eventType?: string) => void
}

/**
 * 协议勾选控件 — agreement（TDesign 圆形 Checkbox + 品牌色多协议链接与 true_value/false_value）
 */
export default function AgreementControl({ item, field, onChange }: ControlProps) {
  const [activeDoc, setActiveDoc] = useState<WebAgreementDocItem | null>(null)
  const config = resolveWebAgreementConfig(item)
  const checked = isWebAgreementChecked(field?.value, config)
  const disabled = !!field?.disabled || !!item.disabled || !!item.readonly

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 6,
        fontSize: 14,
        lineHeight: '22px',
      }}
    >
      <label
        style={{
          position: 'relative',
          display: 'inline-flex',
          alignItems: 'center',
          gap: 10,
          cursor: disabled ? 'not-allowed' : 'pointer',
          color: disabled
            ? 'var(--td-text-color-disabled, rgba(0, 0, 0, 0.26))'
            : 'var(--fs-control-color, var(--td-text-color-primary, rgba(0, 0, 0, 0.9)))',
        }}
      >
        <input
          type="checkbox"
          checked={checked}
          disabled={disabled}
          onChange={(event) => {
            const next = event.currentTarget.checked
            onChange?.(next ? config.trueValue : config.falseValue, 'agreement')
          }}
          style={{
            position: 'absolute',
            opacity: 0,
            width: 20,
            height: 20,
            margin: 0,
            cursor: disabled ? 'not-allowed' : 'pointer',
          }}
        />
        <span
          aria-hidden="true"
          style={{
            width: 18,
            height: 18,
            borderRadius: '50%',
            flexShrink: 0,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxSizing: 'border-box',
            border: checked
              ? 'none'
              : '1.5px solid var(--td-component-stroke, #DCDCDC)',
            background: checked
              ? disabled
                ? 'var(--td-brand-color-disabled, #b5c7ff)'
                : 'var(--td-brand-color, var(--fs-color-primary, #0052D9))'
              : disabled
                ? 'var(--td-bg-color-page, #F3F3F3)'
                : 'transparent',
            transition: 'background 0.15s, border-color 0.15s',
          }}
        >
          {checked && (
            <svg width="11" height="11" viewBox="0 0 12 12" fill="none">
              <path
                d="M2.5 6.2L5 8.7L9.5 3.5"
                stroke="#FFFFFF"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          )}
        </span>
        <span>{config.displayLabel}</span>
      </label>

      {config.hasAgreementLinks && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, paddingLeft: 28 }}>
          {config.agreements.map((doc) => (
            <button
              key={doc.title}
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                setActiveDoc(doc)
              }}
              style={{
                border: 0,
                background: 'transparent',
                padding: 0,
                fontSize: 13,
                color: 'var(--td-brand-color, var(--fs-color-primary, #0052D9))',
                cursor: 'pointer',
              }}
            >
              《{doc.title}》
            </button>
          ))}
        </div>
      )}

      {activeDoc && (
        <div
          onClick={() => setActiveDoc(null)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.6)',
            zIndex: 10000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: 'var(--td-bg-color-container, #fff)',
              width: '80%',
              maxWidth: 400,
              maxHeight: '70vh',
              overflow: 'auto',
              borderRadius: 'var(--td-radius-large, 9px)',
              padding: 16,
            }}
          >
            <div style={{ fontWeight: 600, marginBottom: 8, fontSize: 16 }}>
              {activeDoc.title}
            </div>
            <div
              style={{
                fontSize: 14,
                lineHeight: 1.6,
                color: 'var(--td-text-color-secondary, rgba(0,0,0,0.6))',
              }}
            >
              {activeDoc.content || activeDoc.url || config.displayLabel}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
