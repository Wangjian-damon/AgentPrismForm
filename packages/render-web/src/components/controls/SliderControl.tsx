import React, { useEffect, useState } from 'react'
import { useWebMessages } from '../../i18n'

interface ControlProps {
  item: any
  field?: { value?: any; disabled?: boolean }
  onChange?: (value: any, eventType?: string) => void
}

export default function SliderControl({ item, field, onChange }: ControlProps) {
  const msg = useWebMessages()
  const disabled = !!(field && field.disabled) || !!item.disabled
  const min = Number(item.props?.min ?? 0)
  const max = Number(item.props?.max ?? 100)
  const step = Number(item.props?.step ?? 1)
  const toNumber = (v: unknown) => {
    const n = Number(v)
    return Number.isFinite(n) ? n : min
  }
  const [val, setVal] = useState(toNumber(field?.value))

  useEffect(() => {
    setVal(toNumber(field?.value))
  }, [field?.value])

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, width: '100%' }}>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={val}
        disabled={disabled}
        aria-label={item.label || msg.sliderFallbackAria}
        onChange={(e) => setVal(Number(e.currentTarget.value))}
        onMouseUp={(e) => onChange?.(Number((e.target as HTMLInputElement).value), 'pickChange')}
        onTouchEnd={(e) => onChange?.(Number((e.target as HTMLInputElement).value), 'pickChange')}
        onBlur={(e) => onChange?.(Number(e.currentTarget.value), 'pickChange')}
        style={{
          flex: 1,
          minWidth: 0,
          accentColor: 'var(--td-brand-color, var(--fs-color-primary, #0052D9))',
        }}
      />
      <span
        style={{
          flexShrink: 0,
          minWidth: 32,
          textAlign: 'right',
          fontSize: 'var(--td-font-size-body-large, 16px)',
          color: disabled
            ? 'var(--td-text-color-disabled, rgba(0, 0, 0, 0.26))'
            : 'var(--td-text-color-primary, rgba(0, 0, 0, 0.9))',
        }}
      >
        {val}
      </span>
    </div>
  )
}
