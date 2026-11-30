import React, { useEffect, useState } from 'react'
import { getOptions } from '../../helpers'
import { useFormWebHostHandlers } from '../../hostHandlers'
import { useWebLocale, useWebMessages } from '../../i18n'
import BottomPopup, { RightChevron } from './BottomPopup'

interface ControlProps {
  item: any
  field?: { value?: any; disabled?: boolean; options?: any[] }
  onChange?: (value: any, eventType?: string) => void
}

/**
 * 单选/多选控件 — TDesign Cell + 底部 Picker 弹出层
 */
export default function SelectControl({ item, field, onChange }: ControlProps) {
  const locale = useWebLocale()
  const msg = useWebMessages()
  const host = useFormWebHostHandlers()
  const [dynamicOptions, setDynamicOptions] = useState<Array<{ code: string; name: string }>>([])
  const staticOptions = getOptions(item)
  const options =
    Array.isArray(field?.options) && field.options.length > 0
      ? field.options
      : staticOptions.length > 0
        ? staticOptions
        : dynamicOptions
  const disabled = !!(field && field.disabled) || !!item.disabled || !!item.readonly
  const isMulti = item.props?.isSingle === false
  const [open, setOpen] = useState(false)
  const [selected, setSelected] = useState<any>(field?.value)
  const [draft, setDraft] = useState<any>(field?.value)

  useEffect(() => {
    let cancelled = false
    if (
      (Array.isArray(field?.options) && field.options.length > 0) ||
      staticOptions.length > 0 ||
      dynamicOptions.length > 0 ||
      !host?.loadSelectOptions
    ) {
      return
    }
    Promise.resolve(host.loadSelectOptions({ item }))
      .then((rows) => {
        if (cancelled || !Array.isArray(rows) || rows.length === 0) return
        setDynamicOptions(
          rows.map((r) => ({ code: String(r.code), name: String(r.name) })),
        )
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [dynamicOptions.length, field?.options, host, item, staticOptions.length])

  useEffect(() => {
    setSelected(field?.value)
  }, [field?.value])

  useEffect(() => {
    if (disabled) setOpen(false)
  }, [disabled])

  const openPicker = () => {
    if (disabled) return
    setDraft(
      isMulti
        ? Array.isArray(selected)
          ? [...selected]
          : []
        : selected ?? options[0]?.code ?? '',
    )
    setOpen(true)
  }

  const placeholder = item.placeholder || msg.selectPlaceholderWithLabel(item.label)

  const displayText = (() => {
    if (selected == null || selected === '' || (Array.isArray(selected) && selected.length === 0)) {
      return ''
    }
    if (Array.isArray(selected)) {
      return selected.map((v) => options.find((o) => o.code === v)?.name || v).join(locale === 'en-US' ? ', ' : '、')
    }
    const opt = options.find((o) => o.code === selected)
    return opt ? opt.name : String(selected)
  })()

  const handleTapOption = (code: string) => {
    if (disabled) return
    if (isMulti) {
      const arr = Array.isArray(draft) ? [...draft] : []
      setDraft(arr.includes(code) ? arr.filter((c) => c !== code) : [...arr, code])
    } else {
      setDraft(code)
    }
  }

  const handleConfirm = () => {
    setSelected(draft)
    setOpen(false)
    onChange?.(draft, 'select')
  }

  return (
    <div>
      <button
        type="button"
        disabled={disabled}
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={openPicker}
        style={{
          width: '100%',
          minHeight: 'var(--fs-control-height, 24px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: 'transparent',
          border: 0,
          padding: 0,
          textAlign: 'left',
          cursor: disabled ? 'not-allowed' : 'pointer',
          fontSize: 'var(--fs-control-font-size, var(--td-font-size-body-large, 16px))',
          lineHeight: '24px',
        }}
      >
        <span
          style={{
            flex: 1,
            minWidth: 0,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            color: disabled
              ? 'var(--fs-control-disabled-color, var(--td-text-color-disabled, rgba(0, 0, 0, 0.26)))'
              : displayText
                ? 'var(--fs-control-color, var(--td-text-color-primary, rgba(0, 0, 0, 0.9)))'
                : 'var(--fs-control-placeholder-color, var(--td-text-color-placeholder, rgba(0, 0, 0, 0.4)))',
          }}
        >
          {displayText || placeholder}
        </span>
        <RightChevron disabled={disabled} />
      </button>

      <BottomPopup
        open={open}
        onClose={() => setOpen(false)}
        title={item.props?.dialogTitle || item.label || msg.selectPlaceholder}
        ariaLabel={item.props?.dialogTitle || msg.selectPlaceholderWithLabel(item.label)}
        confirmText={item.props?.confirmText || msg.confirm}
        cancelText={item.props?.cancelText || msg.cancel}
        onConfirm={handleConfirm}
        confirmVisible={options.length > 0}
        dataTestId="select-dropdown-portal"
      >
        <div style={{ overflowY: 'auto', maxHeight: 260, padding: '8px 0' }}>
          {options.length === 0 ? (
            <div
              style={{
                padding: '32px 16px',
                textAlign: 'center',
                color: 'var(--td-text-color-placeholder, rgba(0, 0, 0, 0.4))',
                fontSize: 14,
              }}
            >
              {msg.noOptions}
            </div>
          ) : (
            options.map((opt) => {
              const isActive = isMulti
                ? Array.isArray(draft) && draft.includes(opt.code)
                : draft === opt.code
              return (
                <button
                  key={opt.code}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => handleTapOption(opt.code)}
                  style={{
                    width: '100%',
                    minHeight: 44,
                    border: 0,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 20px',
                    fontSize: 16,
                    lineHeight: '24px',
                    cursor: 'pointer',
                    background: isActive
                      ? 'var(--td-brand-color-light, #f2f3ff)'
                      : 'transparent',
                    color: isActive
                      ? 'var(--td-brand-color, #0052D9)'
                      : 'var(--td-text-color-primary, rgba(0, 0, 0, 0.9))',
                    fontWeight: isActive ? 600 : 400,
                  }}
                >
                  <span>{opt.name}</span>
                  {isActive ? <span aria-hidden="true">✓</span> : null}
                </button>
              )
            })
          )}
        </div>
      </BottomPopup>
    </div>
  )
}
