import React, { useMemo, useState } from 'react'
import { useWebMessages } from '../../i18n'
import BottomPopup, { RightChevron } from './BottomPopup'

interface Opt {
  code: string
  name: string
  child?: Opt[]
}

interface ControlProps {
  item: any
  field?: { value?: any; disabled?: boolean; showValue?: string }
  onChange?: (value: any, eventType?: string) => void
}

/**
 * 级联选择控件 — TDesign Cell + 底部 Cascader 弹出层
 */
export default function CascaderControl({ item, field, onChange }: ControlProps) {
  const msg = useWebMessages()
  const disabled = !!(field && field.disabled) || !!item.disabled || !!item.readonly
  const [open, setOpen] = useState(false)
  const [path, setPath] = useState<Opt[]>([])
  const roots = (item.initOptions || []) as Opt[]
  const current = path.length ? path[path.length - 1]?.child || [] : roots

  const display = useMemo(() => {
    const val = field?.value
    if (!val) return ''
    if (Array.isArray(val)) {
      return val.map((v: any) => (v && typeof v === 'object' ? v.name : String(v))).join(' / ')
    }
    if (typeof val === 'object' && val !== null) {
      if (Array.isArray((val as any).pathNames)) return (val as any).pathNames.join(' / ')
      if ((val as any).name) return String((val as any).name)
    }
    if (field?.showValue) return String(field.showValue)
    return String(val)
  }, [field?.value, field?.showValue])

  return (
    <div>
      <button
        type="button"
        disabled={disabled}
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => {
          if (disabled) return
          setPath([])
          setOpen(true)
        }}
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
          fontSize: 'var(--fs-control-font-size, var(--td-font-size-body-large, 16px))',
          lineHeight: '24px',
          cursor: disabled ? 'not-allowed' : 'pointer',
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
              : display
                ? 'var(--fs-control-color, var(--td-text-color-primary, rgba(0, 0, 0, 0.9)))'
                : 'var(--fs-control-placeholder-color, var(--td-text-color-placeholder, rgba(0, 0, 0, 0.4)))',
          }}
        >
          {display || item.placeholder || msg.selectPlaceholder}
        </span>
        <RightChevron disabled={disabled} />
      </button>

      <BottomPopup
        open={open}
        onClose={() => setOpen(false)}
        title={item.props?.dialogTitle || item.label || msg.selectPlaceholder}
        confirmVisible={false}
        dataTestId="cascader-dropdown-portal"
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            padding: '8px 16px',
            minHeight: 40,
            borderBottom: '1px solid var(--td-component-stroke, #E7E7E7)',
            overflowX: 'auto',
            whiteSpace: 'nowrap',
          }}
        >
          {path.map((p, idx) => (
            <button
              key={p.code}
              type="button"
              onClick={() => setPath(path.slice(0, idx))}
              style={{
                border: 0,
                background: 'transparent',
                padding: 0,
                fontSize: 14,
                fontWeight: 500,
                color: 'var(--td-text-color-primary, rgba(0,0,0,0.9))',
                cursor: 'pointer',
              }}
            >
              {p.name}
            </button>
          ))}
          <span
            style={{
              fontSize: 14,
              fontWeight: 600,
              color: 'var(--td-brand-color, #0052D9)',
              borderBottom: '2px solid var(--td-brand-color, #0052D9)',
              paddingBottom: 4,
            }}
          >
            {msg.selectPlaceholder}
          </span>
        </div>

        <div style={{ overflowY: 'auto', maxHeight: 280, padding: '4px 0' }}>
          {current.map((opt) => (
            <button
              key={opt.code}
              type="button"
              onClick={() => {
                const next = [...path, opt]
                if (opt.child?.length) {
                  setPath(next)
                  return
                }
                onChange?.(
                  {
                    code: opt.code,
                    name: opt.name,
                    pathCodes: next.map((n) => n.code),
                    pathNames: next.map((n) => n.name),
                  },
                  'pickChange',
                )
                setOpen(false)
              }}
              style={{
                display: 'flex',
                width: '100%',
                alignItems: 'center',
                justifyContent: 'space-between',
                background: 'transparent',
                border: 0,
                padding: '12px 20px',
                cursor: 'pointer',
                textAlign: 'left',
                fontSize: 16,
                lineHeight: '24px',
                color: 'var(--td-text-color-primary, rgba(0,0,0,0.9))',
              }}
            >
              <span>{opt.name}</span>
              {!!opt.child?.length && <RightChevron />}
            </button>
          ))}
          {!current.length && (
            <div
              style={{
                textAlign: 'center',
                color: 'var(--td-text-color-placeholder, rgba(0,0,0,0.4))',
                fontSize: 14,
                padding: '28px 0',
              }}
            >
              {msg.noOptions}
            </div>
          )}
        </div>
      </BottomPopup>
    </div>
  )
}
