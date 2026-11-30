import React, { useEffect, useMemo, useRef, useState } from 'react'
import BottomPopup, { RightChevron } from './BottomPopup'
import { resolveWebDateGranularity } from '../../dateHelpers'
import { useWebLocale, useWebMessages } from '../../i18n'

interface ControlProps {
  item: any
  field?: { value?: any; disabled?: boolean }
  onChange?: (value: any, eventType?: string) => void
}

function normalizeRange(v: unknown): [string, string] {
  if (Array.isArray(v)) return [String(v[0] || ''), String(v[1] || '')]
  if (v && typeof v === 'object') {
    const obj = v as { start?: string; end?: string }
    return [String(obj.start || ''), String(obj.end || '')]
  }
  return ['', '']
}

function parseDateParts(raw: string): [number, number, number] {
  const ym = raw.match(/^(\d{4})-(\d{1,2})$/)
  if (ym) {
    return [Number(ym[1]), Number(ym[2]), 1]
  }
  const yOnly = raw.match(/^(\d{4})$/)
  if (yOnly) {
    return [Number(yOnly[1]), 1, 1]
  }
  const m = raw.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/)
  if (m) {
    return [Number(m[1]), Number(m[2]), Number(m[3])]
  }
  const now = new Date()
  return [now.getFullYear(), now.getMonth() + 1, now.getDate()]
}

function daysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate()
}

function formatDate(
  year: number,
  month: number,
  day: number,
  granularity: 'year' | 'month' | 'day',
): string {
  const y = String(year).padStart(4, '0')
  if (granularity === 'year') return y
  const m = String(month).padStart(2, '0')
  if (granularity === 'month') return `${y}-${m}`
  const d = String(day).padStart(2, '0')
  return `${y}-${m}-${d}`
}

const DEFAULT_YEARS = Array.from({ length: 101 }, (_, i) => 1950 + i)
const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1)

function resolveYearOptions(minDate?: string, maxDate?: string): number[] {
  const minY = minDate ? Number(String(minDate).slice(0, 4)) : 1950
  const maxY = maxDate ? Number(String(maxDate).slice(0, 4)) : 2050
  const start = Number.isFinite(minY) && minY >= 1900 && minY <= 2100 ? minY : 1950
  const end = Number.isFinite(maxY) && maxY >= start && maxY <= 2100 ? maxY : 2050
  if (start === 1950 && end === 2050) return DEFAULT_YEARS
  return Array.from({ length: end - start + 1 }, (_, i) => start + i)
}

/**
 * 日期控件 — TDesign Cell + 底部 DateTimePicker 弹出层（YYYY / YYYY-MM / YYYY-MM-DD / dateRange / 长期有效）
 */
export default function DateControl({ item, field, onChange }: ControlProps) {
  const locale = useWebLocale()
  const msg = useWebMessages()
  const disabled = !!field?.disabled || !!item.disabled || !!item.readonly
  const isRange = item.type === 'dateRange'
  const allowLongTerm = Boolean(item.props?.allowLongTerm)
  const years = useMemo(
    () => resolveYearOptions(item.props?.minDate, item.props?.maxDate),
    [item.props?.minDate, item.props?.maxDate],
  )
  const dateConfig = useMemo(() => resolveWebDateGranularity(item, locale), [item, locale])
  const [single, setSingle] = useState(field?.value == null ? '' : String(field.value))
  const [start, setStart] = useState(normalizeRange(field?.value)[0])
  const [end, setEnd] = useState(normalizeRange(field?.value)[1])

  const [activeTarget, setActiveTarget] = useState<'single' | 'start' | 'end' | null>(null)
  const [draftYear, setDraftYear] = useState(2026)
  const [draftMonth, setDraftMonth] = useState(1)
  const [draftDay, setDraftDay] = useState(1)

  const yearColRef = useRef<HTMLDivElement>(null)
  const monthColRef = useRef<HTMLDivElement>(null)
  const dayColRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (isRange) {
      const [s, e] = normalizeRange(field?.value)
      setStart(s)
      setEnd(e)
    } else {
      setSingle(field?.value == null || field?.value === '' ? '' : String(field.value))
    }
  }, [field?.value, isRange])

  useEffect(() => {
    if (disabled) setActiveTarget(null)
  }, [disabled])

  const openPicker = (target: 'single' | 'start' | 'end', current: string) => {
    if (disabled) return
    const [y, m, d] = parseDateParts(current)
    setDraftYear(y)
    setDraftMonth(m)
    setDraftDay(Math.min(d, daysInMonth(y, m)))
    setActiveTarget(target)
  }

  useEffect(() => {
    if (!activeTarget) return
    const scrollActive = (container: HTMLDivElement | null) => {
      const el = container?.querySelector<HTMLElement>('[aria-pressed="true"]')
      if (el && container) {
        container.scrollTop = Math.max(0, el.offsetTop - container.clientHeight / 2 + el.clientHeight / 2)
      }
    }
    const id = requestAnimationFrame(() => {
      scrollActive(yearColRef.current)
      scrollActive(monthColRef.current)
      scrollActive(dayColRef.current)
    })
    return () => cancelAnimationFrame(id)
  }, [activeTarget])

  const maxDay = useMemo(() => daysInMonth(draftYear, draftMonth), [draftYear, draftMonth])
  const days = useMemo(() => Array.from({ length: maxDay }, (_, i) => i + 1), [maxDay])

  const clampedDay = Math.min(draftDay, maxDay)

  const handleConfirm = () => {
    const formatted = formatDate(draftYear, draftMonth, clampedDay, dateConfig.granularity)
    if (activeTarget === 'single') {
      setSingle(formatted)
      onChange?.(formatted, 'pickChange')
    } else if (activeTarget === 'start') {
      setStart(formatted)
      onChange?.(formatted || end ? [formatted, end] : '', 'pickChange')
    } else if (activeTarget === 'end') {
      setEnd(formatted)
      onChange?.(start || formatted ? [start, formatted] : '', 'pickChange')
    }
    setActiveTarget(null)
  }

  const renderTrigger = (
    value: string,
    placeholder: string,
    ariaLabel: string,
    target: 'single' | 'start' | 'end',
  ) => (
    <button
      type="button"
      disabled={disabled}
      aria-label={ariaLabel}
      aria-haspopup="dialog"
      aria-expanded={activeTarget === target}
      onClick={() => openPicker(target, value)}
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
          color: disabled
            ? 'var(--fs-control-disabled-color, var(--td-text-color-disabled, rgba(0, 0, 0, 0.26)))'
            : value
              ? 'var(--fs-control-color, var(--td-text-color-primary, rgba(0, 0, 0, 0.9)))'
              : 'var(--fs-control-placeholder-color, var(--td-text-color-placeholder, rgba(0, 0, 0, 0.4)))',
        }}
      >
        {value || placeholder}
      </span>
      <RightChevron disabled={disabled} />
    </button>
  )

  const colStyle: React.CSSProperties = {
    flex: 1,
    height: 220,
    overflowY: 'auto',
    position: 'relative',
  }

  const colItemStyle = (active: boolean): React.CSSProperties => ({
    width: '100%',
    height: 40,
    border: 0,
    background: active ? 'var(--td-brand-color-light, #f2f3ff)' : 'transparent',
    color: active
      ? 'var(--td-brand-color, #0052D9)'
      : 'var(--td-text-color-secondary, rgba(0, 0, 0, 0.6))',
    fontWeight: active ? 600 : 400,
    fontSize: active ? 16 : 15,
    cursor: 'pointer',
    textAlign: 'center',
  })

  const toggleLongTerm = () => {
    if (disabled) return
    if (isRange) {
      const nextEnd = end === 'long_term' ? '' : 'long_term'
      setEnd(nextEnd)
      onChange?.(start || nextEnd ? [start, nextEnd] : '', 'pickChange')
    } else {
      const next = single === 'long_term' ? '' : 'long_term'
      setSingle(next)
      onChange?.(next, 'pickChange')
    }
  }

  return (
    <div>
      {isRange ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: 110 }}>
            {renderTrigger(start, msg.dateStart, `${item.label || msg.dateLabelFallback} ${msg.dateStart}`, 'start')}
          </div>
          <span style={{ fontSize: 13, color: 'var(--td-text-color-secondary, rgba(0,0,0,0.6))' }}>{msg.dateTo}</span>
          <div style={{ flex: 1, minWidth: 110 }}>
            {renderTrigger(
              end === 'long_term' ? msg.dateLongTerm : end,
              msg.dateEnd,
              `${item.label || msg.dateLabelFallback} ${msg.dateEnd}`,
              'end',
            )}
          </div>
          {allowLongTerm ? (
            <button
              type="button"
              disabled={disabled}
              aria-pressed={end === 'long_term'}
              onClick={toggleLongTerm}
              style={{
                padding: '3px 10px',
                borderRadius: 999,
                border:
                  end === 'long_term'
                    ? '1px solid var(--fs-brand, var(--td-brand-color, #0052D9))'
                    : '1px solid var(--td-component-stroke, #CBD5E1)',
                background:
                  end === 'long_term'
                    ? 'var(--fs-brand-soft, var(--td-brand-color-light, #EEF4FF))'
                    : '#FFFFFF',
                color:
                  end === 'long_term'
                    ? 'var(--fs-brand, var(--td-brand-color, #0052D9))'
                    : '#475569',
                fontSize: 12,
                fontWeight: end === 'long_term' ? 600 : 400,
                cursor: disabled ? 'not-allowed' : 'pointer',
              }}
            >
              {msg.dateLongTerm}
            </button>
          ) : null}
        </div>
      ) : (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            {renderTrigger(
              single === 'long_term' ? msg.dateLongTerm : single,
              dateConfig.placeholder,
              item.label || msg.dateLabelFallback,
              'single',
            )}
          </div>
          {allowLongTerm ? (
            <button
              type="button"
              disabled={disabled}
              aria-pressed={single === 'long_term'}
              onClick={toggleLongTerm}
              style={{
                padding: '3px 10px',
                borderRadius: 999,
                border:
                  single === 'long_term'
                    ? '1px solid var(--fs-brand, var(--td-brand-color, #0052D9))'
                    : '1px solid var(--td-component-stroke, #CBD5E1)',
                background:
                  single === 'long_term'
                    ? 'var(--fs-brand-soft, var(--td-brand-color-light, #EEF4FF))'
                    : '#FFFFFF',
                color:
                  single === 'long_term'
                    ? 'var(--fs-brand, var(--td-brand-color, #0052D9))'
                    : '#475569',
                fontSize: 12,
                cursor: disabled ? 'not-allowed' : 'pointer',
              }}
            >
              {msg.dateLongTerm}
            </button>
          ) : null}
        </div>
      )}

      <BottomPopup
        open={activeTarget !== null}
        onClose={() => setActiveTarget(null)}
        title={msg.dateSelectTitle(item.label)}
        onConfirm={handleConfirm}
        dataTestId="date-picker-portal"
      >
        <div style={{ display: 'flex', padding: '4px 8px' }}>
          <div ref={yearColRef} style={colStyle} aria-label={msg.dateYearAria}>
            {years.map((y) => {
              const active = y === draftYear
              return (
                <button
                  key={y}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setDraftYear(y)}
                  style={colItemStyle(active)}
                >
                  {msg.dateYearOption(y)}
                </button>
              )
            })}
          </div>
          {dateConfig.granularity !== 'year' && (
            <div ref={monthColRef} style={colStyle} aria-label={msg.dateMonthAria}>
              {MONTHS.map((m) => {
                const active = m === draftMonth
                return (
                  <button
                    key={m}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setDraftMonth(m)}
                    style={colItemStyle(active)}
                  >
                    {msg.dateMonthOption(m)}
                  </button>
                )
              })}
            </div>
          )}
          {dateConfig.granularity === 'day' && (
            <div ref={dayColRef} style={colStyle} aria-label={msg.dateDayAria}>
              {days.map((d) => {
                const active = d === clampedDay
                return (
                  <button
                    key={d}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setDraftDay(d)}
                    style={colItemStyle(active)}
                  >
                    {msg.dateDayOption(d)}
                  </button>
                )
              })}
            </div>
          )}
        </div>
      </BottomPopup>
    </div>
  )
}
