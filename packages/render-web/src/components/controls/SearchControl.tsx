import React, { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useFormThemeCssVars } from '../../theme'
import { useFormWebHostHandlers } from '../../hostHandlers'
import { useWebMessages } from '../../i18n'
import { buildWebSearchInjects, normalizeWebSearchOption } from '../../searchHelpers'

export { buildWebSearchInjects, normalizeWebSearchOption }

/** ControlProps（控件属性） */
interface ControlProps {
  item: any
  field?: { value?: any; disabled?: boolean }
  formCore?: {
    fields?: Record<string, { value?: any; city?: string; showValue?: string }>
    fetchApi?: (apiId: string, injects?: Record<string, any>) => Promise<any>
  }
  onChange?: (value: any, eventType?: string, extraFields?: Record<string, any>) => void
}

/**
 * SearchControl（搜索控件 — 对齐 TDesign Search shape="square" + resultList）
 * 通过 FormCore（表单核心运行时）调用已登记的搜索 API；不直接访问网络。
 */
export default function SearchControl({ item, field, formCore, onChange }: ControlProps) {
  const themeCssVars = useFormThemeCssVars()
  const host = useFormWebHostHandlers()
  const msg = useWebMessages()
  const [inputValue, setInputValue] = useState('')
  const [results, setResults] = useState<any[]>([])
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [menuBox, setMenuBox] = useState<{ top: number; left: number; width: number } | null>(null)
  const editing = useRef(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const triggerRef = useRef<HTMLDivElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (editing.current) return
    const value = field?.value
    if (value && typeof value === 'object' && value.name) setInputValue(value.name)
    else setInputValue(value == null ? '' : String(value))
  }, [field?.value])

  const updateMenuPosition = useCallback(() => {
    const rect = triggerRef.current?.getBoundingClientRect()
    if (!rect) return
    setMenuBox({ top: rect.bottom + 4, left: rect.left, width: rect.width })
  }, [])

  const search = useCallback(async (keyword: string) => {
    const apiId = item.props?.searchApi
    const canFetchApi = Boolean(apiId && formCore?.fetchApi)
    const canHostSearch = Boolean(host?.searchSuggest)
    if (!canFetchApi && !canHostSearch) return
    setLoading(true)
    try {
      let rawData: any[] = []
      if (canFetchApi) {
        const injects = buildWebSearchInjects(keyword, item.props, formCore!.fields)
        const response = await formCore!.fetchApi!(apiId, injects)
        rawData = Array.isArray(response)
          ? response
          : response?.data?.list || response?.data || response?.list || []
      } else if (host?.searchSuggest) {
        rawData = (await host.searchSuggest(keyword, { item })) || []
      }
      const normalized = Array.isArray(rawData)
        ? rawData
            .map((row) => normalizeWebSearchOption(row, item.props?.valueCustomKey))
            .filter((row) => Boolean(row.name || row.code))
        : []
      setResults(normalized)
      if (normalized.length > 0) {
        updateMenuPosition()
        setOpen(true)
      } else {
        setOpen(false)
      }
    } catch {
      setResults([])
      setOpen(false)
    } finally {
      setLoading(false)
    }
  }, [formCore, item.props, updateMenuPosition])

  useEffect(() => {
    if (!open) return
    const onOutside = (event: MouseEvent) => {
      const target = event.target as Node
      if (triggerRef.current?.contains(target) || menuRef.current?.contains(target)) return
      setOpen(false)
    }
    const onViewportChange = () => updateMenuPosition()
    document.addEventListener('mousedown', onOutside)
    window.addEventListener('scroll', onViewportChange, true)
    window.addEventListener('resize', onViewportChange)
    return () => {
      document.removeEventListener('mousedown', onOutside)
      window.removeEventListener('scroll', onViewportChange, true)
      window.removeEventListener('resize', onViewportChange)
    }
  }, [open, updateMenuPosition])

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current)
  }, [])

  const disabled = Boolean(field?.disabled || item.disabled || item.readonly)
  const selectResult = (option: any) => {
    const normalized =
      option && option.raw ? option : normalizeWebSearchOption(option, item.props?.valueCustomKey)
    const label = normalized.name
    setInputValue(label)
    editing.current = false
    setOpen(false)
    setResults([])
    const extraResKeys: string[] = Array.isArray(item.props?.extraResKeys)
      ? item.props.extraResKeys.filter(Boolean)
      : []
    if (extraResKeys.length > 0) {
      const nextValue: Record<string, any> = { code: normalized.code, name: label }
      const extraFields: Record<string, any> = {}
      for (const k of extraResKeys) {
        if (k in normalized.raw) {
          nextValue[k] = normalized.raw[k]
          extraFields[k] = normalized.raw[k]
        }
      }
      onChange?.(
        nextValue,
        'searchChange',
        Object.keys(extraFields).length > 0 ? extraFields : undefined,
      )
      return
    }
    onChange?.(label, 'searchChange')
  }

  const menu = open && menuBox && typeof document !== 'undefined'
    ? createPortal(
        <div
          ref={menuRef}
          data-testid="search-dropdown-portal"
          style={{
            ...(themeCssVars as React.CSSProperties),
            position: 'fixed',
            top: menuBox.top,
            left: menuBox.left,
            width: menuBox.width,
            zIndex: 10000,
            maxHeight: 240,
            overflowY: 'auto',
            background: 'var(--td-bg-color-container, #FFFFFF)',
            border: '1px solid var(--td-component-stroke, #E7E7E7)',
            borderRadius: 'var(--td-radius-default, 6px)',
            boxShadow: '0 6px 20px rgba(0, 0, 0, 0.12)',
          }}
        >
          {results.map((option, index) => (
            <div
              key={`${option.code || option.creditCode || option.name || 'option'}-${index}`}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => selectResult(option)}
              style={{
                padding: '10px 12px',
                cursor: 'pointer',
                borderBottom:
                  index === results.length - 1
                    ? 'none'
                    : '1px solid var(--td-component-stroke, #E7E7E7)',
                fontSize: 14,
                lineHeight: '20px',
              }}
            >
              <div style={{ color: 'var(--td-text-color-primary, rgba(0, 0, 0, 0.9))' }}>
                {option.name || option.value}
              </div>
              {(option.code || option.creditCode) && (
                <small style={{ color: 'var(--td-text-color-secondary, rgba(0, 0, 0, 0.6))', fontSize: 12 }}>
                  {option.code || option.creditCode}
                </small>
              )}
            </div>
          ))}
        </div>,
        document.body,
      )
    : null

  return (
    <>
      <div
        ref={triggerRef}
        style={{
          position: 'relative',
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          padding: '4px 10px',
          borderRadius: 'var(--td-radius-default, 6px)',
          background: 'var(--td-bg-color-page, #F3F3F3)',
        }}
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 16 16"
          fill="none"
          aria-hidden="true"
          style={{ flexShrink: 0, color: 'var(--td-text-color-placeholder, rgba(0, 0, 0, 0.4))' }}
        >
          <circle cx="7.2" cy="7.2" r="4.7" stroke="currentColor" strokeWidth="1.4" />
          <path d="M10.8 10.8L13.5 13.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
        <input
          type="text"
          value={inputValue}
          placeholder={item.placeholder || msg.searchPlaceholder(item.label)}
          disabled={disabled}
          maxLength={item.props?.maxlength > 0 ? item.props.maxlength : undefined}
          onChange={(event) => {
            const value = event.target.value
            setInputValue(value)
            editing.current = true
            if (timer.current) clearTimeout(timer.current)
            if (!value.trim()) {
              setResults([])
              setOpen(false)
              return
            }
            timer.current = setTimeout(() => void search(value.trim()), 180)
          }}
          onFocus={() => {
            if (results.length > 0 && inputValue) {
              updateMenuPosition()
              setOpen(true)
            }
          }}
          onBlur={() => {
            window.setTimeout(() => {
              if (editing.current) onChange?.(inputValue.trim(), 'inputBlur')
              editing.current = false
              setOpen(false)
            }, 150)
          }}
          style={{
            flex: 1,
            minWidth: 0,
            boxSizing: 'border-box',
            border: 'none',
            outline: 'none',
            background: 'transparent',
            color: disabled
              ? 'var(--td-text-color-disabled, rgba(0, 0, 0, 0.26))'
              : 'var(--td-text-color-primary, rgba(0, 0, 0, 0.9))',
            fontSize: 'var(--fs-control-font-size, var(--td-font-size-body-large, 16px))',
            lineHeight: '24px',
            padding: 0,
            minHeight: 'var(--fs-control-height, 24px)',
          }}
        />
        {loading && (
          <span
            style={{
              flexShrink: 0,
              color: 'var(--td-text-color-secondary, rgba(0, 0, 0, 0.6))',
              fontSize: 12,
            }}
          >
            {msg.searching}
          </span>
        )}
      </div>
      {menu}
    </>
  )
}
