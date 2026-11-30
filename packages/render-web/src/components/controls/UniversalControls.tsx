import React, { useRef, useState } from 'react'
import { useFormWebHostHandlers } from '../../hostHandlers'
import { validateWebUploadFile } from '../../inputExperience'
import { useWebLocale, useWebMessages } from '../../i18n'

interface UniversalControlProps {
  item: any
  field?: { value?: any; disabled?: boolean }
  onChange?: (value: any, eventType?: string) => void
}

function normalizeOptions(item: any): Array<{ code: string; name: string; disabled?: boolean }> {
  const raw = Array.isArray(item?.initOptions)
    ? item.initOptions
    : Array.isArray(item?.props?.options)
      ? item.props.options
      : []
  return raw.map((o: any) => ({
    code: String(o?.code ?? o?.value ?? o?.id ?? ''),
    name: String(o?.name ?? o?.label ?? o?.title ?? o?.code ?? ''),
    disabled: Boolean(o?.disabled),
  }))
}

/** 开关控件（switch） */
export function SwitchControl({ item, field, onChange }: UniversalControlProps) {
  const msg = useWebMessages()
  const disabled = !!(field && field.disabled) || !!item.disabled || !!item.readonly
  const trueVal = item.props?.trueValue ?? true
  const falseVal = item.props?.falseValue ?? false
  const checked = field?.value === trueVal || field?.value === true || field?.value === '1' || field?.value === 1

  const toggle = () => {
    if (disabled) return
    onChange?.(checked ? falseVal : trueVal, 'change')
  }

  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
      <span style={{ fontSize: 13, color: 'var(--td-text-color-secondary, #64748B)' }}>
        {checked ? item.props?.activeText || msg.switchOn : item.props?.inactiveText || msg.switchOff}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={toggle}
        style={{
          width: 46,
          height: 26,
          borderRadius: 999,
          border: 0,
          padding: 2,
          background: checked ? 'var(--fs-brand, var(--td-brand-color, #0052D9))' : '#CBD5E1',
          position: 'relative',
          cursor: disabled ? 'not-allowed' : 'pointer',
          opacity: disabled ? 0.55 : 1,
          transition: 'background 0.18s ease',
        }}
      >
        <span
          style={{
            display: 'block',
            width: 22,
            height: 22,
            borderRadius: '50%',
            background: '#FFFFFF',
            boxShadow: '0 1px 3px rgba(15, 23, 42, 0.25)',
            transform: checked ? 'translateX(20px)' : 'translateX(0)',
            transition: 'transform 0.18s ease',
          }}
        />
      </button>
    </div>
  )
}

/** 平铺单选/多选标签组（radioGroup / checkboxGroup） */
export function ChoiceGroupControl({ item, field, onChange }: UniversalControlProps) {
  const msg = useWebMessages()
  const disabled = !!(field && field.disabled) || !!item.disabled || !!item.readonly
  const isMulti = item.type === 'checkboxGroup'
  const options = normalizeOptions(item)
  const [guardMsg, setGuardMsg] = useState('')
  const maxSelect = typeof item.props?.maxSelect === 'number' ? item.props.maxSelect : undefined
  const minSelect = typeof item.props?.minSelect === 'number' ? item.props.minSelect : undefined

  const currentMulti: string[] = Array.isArray(field?.value)
    ? field.value.map((x: unknown) => String(x))
    : typeof field?.value === 'string' && field.value
      ? field.value.split(',').filter(Boolean)
      : []

  const currentSingle = field?.value == null ? '' : String(field.value)

  const handleToggle = (code: string, optDisabled?: boolean) => {
    if (disabled || optDisabled) return
    setGuardMsg('')
    if (!isMulti) {
      onChange?.(code, 'pickChange')
      return
    }
    const exists = currentMulti.includes(code)
    let next: string[]
    if (exists) {
      if (minSelect && currentMulti.length <= minSelect) {
        setGuardMsg(msg.minSelectError(minSelect))
        return
      }
      next = currentMulti.filter((c) => c !== code)
    } else {
      if (maxSelect && currentMulti.length >= maxSelect) {
        setGuardMsg(msg.maxSelectError(maxSelect))
        return
      }
      next = [...currentMulti, code]
    }
    onChange?.(next, 'pickChange')
  }

  return (
    <div style={{ width: '100%' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {options.map((opt) => {
          const active = isMulti ? currentMulti.includes(opt.code) : currentSingle === opt.code
          const isOptDisabled = disabled || opt.disabled
          return (
            <button
              key={opt.code}
              type="button"
              disabled={isOptDisabled}
              aria-pressed={active}
              onClick={() => handleToggle(opt.code, opt.disabled)}
              style={{
                padding: '6px 12px',
                borderRadius: 999,
                border: active
                  ? '1px solid var(--fs-brand, var(--td-brand-color, #0052D9))'
                  : '1px solid var(--td-component-stroke, #CBD5E1)',
                background: active
                  ? 'var(--fs-brand-soft, var(--td-brand-color-light, #EEF4FF))'
                  : '#FFFFFF',
                color: active
                  ? 'var(--fs-brand, var(--td-brand-color, #0052D9))'
                  : 'var(--td-text-color-primary, #1E293B)',
                fontSize: 13,
                fontWeight: active ? 600 : 400,
                cursor: isOptDisabled ? 'not-allowed' : 'pointer',
                opacity: isOptDisabled ? 0.5 : 1,
                transition: 'all 0.15s ease',
              }}
            >
              {isMulti ? `${active ? '✓ ' : ''}${opt.name}` : opt.name}
            </button>
          )
        })}
      </div>
      {guardMsg ? (
        <div style={{ fontSize: 12, color: 'var(--td-error-color, #D54941)', marginTop: 4 }}>
          {guardMsg}
        </div>
      ) : null}
    </div>
  )
}

/** 步进器（stepper） */
export function StepperControl({ item, field, onChange }: UniversalControlProps) {
  const msg = useWebMessages()
  const disabled = !!(field && field.disabled) || !!item.disabled || !!item.readonly
  const min = typeof item.props?.min === 'number' ? item.props.min : 0
  const max = typeof item.props?.max === 'number' ? item.props.max : 9999
  const step = typeof item.props?.step === 'number' && item.props.step > 0 ? item.props.step : 1
  const current =
    field?.value !== undefined && field?.value !== null && field?.value !== ''
      ? Number(field.value)
      : min

  const update = (next: number) => {
    if (disabled) return
    const clamped = Math.max(min, Math.min(max, Number(next.toFixed(6))))
    onChange?.(clamped, 'change')
  }

  const btnStyle = (isOff: boolean): React.CSSProperties => ({
    width: 30,
    height: 30,
    borderRadius: 8,
    border: '1px solid var(--td-component-stroke, #CBD5E1)',
    background: isOff ? '#F1F5F9' : '#FFFFFF',
    color: isOff ? '#94A3B8' : 'var(--td-text-color-primary, #0F172A)',
    fontSize: 16,
    fontWeight: 600,
    cursor: isOff ? 'not-allowed' : 'pointer',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 0,
  })

  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
      <button
        type="button"
        aria-label={msg.decreaseAria}
        disabled={disabled || current <= min}
        onClick={() => update(current - step)}
        style={btnStyle(disabled || current <= min)}
      >
        −
      </button>
      <span
        style={{
          minWidth: 32,
          textAlign: 'center',
          fontSize: 15,
          fontWeight: 600,
          color: 'var(--td-text-color-primary, #0F172A)',
        }}
      >
        {current}
        {item.props?.unit ? <span style={{ fontSize: 12, color: '#64748B', marginLeft: 2 }}>{item.props.unit}</span> : null}
      </span>
      <button
        type="button"
        aria-label={msg.increaseAria}
        disabled={disabled || current >= max}
        onClick={() => update(current + step)}
        style={btnStyle(disabled || current >= max)}
      >
        +
      </button>
    </div>
  )
}

/** 评分控件（rate） */
export function RateControl({ item, field, onChange }: UniversalControlProps) {
  const msg = useWebMessages()
  const disabled = !!(field && field.disabled) || !!item.disabled || !!item.readonly
  const max = typeof item.props?.max === 'number' && item.props.max > 0 ? item.props.max : 5
  const score = Number(field?.value) || 0

  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
      {Array.from({ length: max }, (_, idx) => {
        const star = idx + 1
        const active = star <= score
        return (
          <button
            key={star}
            type="button"
            aria-label={msg.starAria(star)}
            aria-pressed={active}
            disabled={disabled}
            onClick={() => !disabled && onChange?.(star, 'change')}
            style={{
              border: 0,
              background: 'transparent',
              padding: '0 2px',
              fontSize: 22,
              lineHeight: 1,
              color: active ? '#F59E0B' : '#CBD5E1',
              cursor: disabled ? 'not-allowed' : 'pointer',
              transition: 'transform 0.12s ease',
            }}
          >
            ★
          </button>
        )
      })}
      {score > 0 ? (
        <span style={{ fontSize: 13, color: '#64748B', marginLeft: 4 }}>
          {msg.rateScore(score, max)}
        </span>
      ) : null}
    </div>
  )
}

interface UploadedFileRecord {
  name: string
  url: string
  size?: number
}

function normalizeFileRecords(v: unknown, fallbackName: string): UploadedFileRecord[] {
  if (!Array.isArray(v)) return []
  return v
    .map((entry: any) => {
      if (typeof entry === 'string') return { name: entry.split('/').pop() || entry, url: entry }
      if (entry && typeof entry === 'object') {
        return {
          name: String(entry.name || entry.url || fallbackName),
          url: String(entry.url || ''),
          size: typeof entry.size === 'number' ? entry.size : undefined,
        }
      }
      return null
    })
    .filter(Boolean) as UploadedFileRecord[]
}

/** 通用文件上传（fileUpload：PDF/Word/Excel/ZIP 等附件） */
export function FileUploadControl({ item, field, onChange }: UniversalControlProps) {
  const locale = useWebLocale()
  const msg = useWebMessages()
  const host = useFormWebHostHandlers()
  const disabled = !!(field && field.disabled) || !!item.disabled || !!item.readonly
  const maxCount = Number(item.props?.maxCount) || 3
  const maxSizeMB = typeof item.props?.maxSizeMB === 'number' ? item.props.maxSizeMB : 10
  const acceptList: string[] = Array.isArray(item.props?.accept)
    ? item.props.accept
    : typeof item.props?.accept === 'string' && item.props.accept
      ? item.props.accept.split(',').map((s: string) => s.trim()).filter(Boolean)
      : ['.pdf', '.doc', '.docx', '.xls', '.xlsx', '.png', '.jpg', '.jpeg']
  const [busy, setBusy] = useState(false)
  const [guardError, setGuardError] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const records = normalizeFileRecords(field?.value, msg.uploadFileFallbackName)
  const canAdd = records.length < maxCount && !disabled && !busy

  async function handleFiles(files: File[]) {
    if (!files.length || disabled) return
    setGuardError('')
    const room = maxCount - records.length
    const slice = files.slice(0, Math.max(0, room))
    for (const file of slice) {
      const check = validateWebUploadFile(
        { name: file.name, size: file.size, type: file.type },
        { maxSizeMB, accept: acceptList, locale },
      )
      if (!check.valid) {
        setGuardError(check.reason || msg.uploadFileInvalid)
        return
      }
    }
    setBusy(true)
    try {
      const added: UploadedFileRecord[] = []
      for (const file of slice) {
        if (host?.uploadFile) {
          const res = await host.uploadFile(
            { name: file.name, size: file.size, raw: file },
            { item },
          )
          if (!res?.url) throw new Error(msg.uploadMissingUrl)
          added.push({ name: file.name, url: res.url, size: file.size })
        } else {
          added.push({ name: file.name, url: URL.createObjectURL(file), size: file.size })
        }
      }
      onChange?.([...records, ...added], 'pickChange')
    } catch (e: any) {
      setGuardError(e?.message || msg.uploadFileFailed)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div style={{ width: '100%', paddingTop: 2 }}>
      {records.map((rec, idx) => (
        <div
          key={`${rec.name}-${idx}`}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
            padding: '7px 10px',
            marginBottom: 6,
            borderRadius: 8,
            background: '#F8FAFC',
            border: '1px solid #E2E8F0',
            fontSize: 13,
          }}
        >
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            📎 {rec.name}
            {typeof rec.size === 'number' ? (
              <span style={{ color: '#94A3B8', marginLeft: 6, fontSize: 11 }}>
                ({(rec.size / 1024).toFixed(0)} KB)
              </span>
            ) : null}
          </span>
          {!disabled ? (
            <button
              type="button"
              onClick={() => onChange?.(records.filter((_, i) => i !== idx), 'pickChange')}
              style={{
                border: 0,
                background: 'transparent',
                color: '#EF4444',
                fontSize: 12,
                cursor: 'pointer',
                flexShrink: 0,
              }}
            >
              {msg.remove}
            </button>
          ) : null}
        </div>
      ))}
      {canAdd ? (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          style={{
            width: '100%',
            padding: '9px 12px',
            borderRadius: 8,
            border: '1px dashed var(--td-component-stroke, #CBD5E1)',
            background: '#F8FAFC',
            color: 'var(--fs-brand, var(--td-brand-color, #0052D9))',
            fontSize: 13,
            fontWeight: 500,
            cursor: 'pointer',
            textAlign: 'center',
          }}
        >
          {busy
            ? (locale === 'en-US' ? 'Uploading…' : '上传中...')
            : (locale === 'en-US'
                ? `+ Upload file (≤${maxSizeMB}MB, max ${maxCount})`
                : `+ 选择附件（≤${maxSizeMB}MB，最多 ${maxCount} 个）`)}
        </button>
      ) : null}
      <input
        ref={inputRef}
        type="file"
        accept={acceptList.join(',')}
        multiple={maxCount > 1}
        hidden
        onChange={(e) => {
          const files = Array.from(e.currentTarget.files || [])
          e.currentTarget.value = ''
          void handleFiles(files)
        }}
      />
      {guardError ? (
        <div style={{ fontSize: 12, color: 'var(--td-error-color, #D54941)', marginTop: 4 }}>
          {guardError}
        </div>
      ) : null}
    </div>
  )
}
