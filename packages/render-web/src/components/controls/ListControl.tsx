import React, { useState } from 'react'
import { getSubItems } from '../../helpers'
import { useWebMessages } from '../../i18n'
import InputControl from './InputControl'
import SelectControl from './SelectControl'
import DateControl from './DateControl'
import {
  SwitchControl,
  ChoiceGroupControl,
  StepperControl,
  RateControl,
} from './UniversalControls'

interface ControlProps {
  item: any
  field?: { value?: any; disabled?: boolean }
  onChange?: (value: any, eventType?: string) => void
}

/**
 * 可重复子表单 — list（TDesign 卡片分组风格）
 * 支持添加/删除行，每行渲染 subItems 定义的字段。
 */
export default function ListControl({ item, field, onChange }: ControlProps) {
  const msg = useWebMessages()
  const subItems = getSubItems(item)
  const listMeta = item.listMeta || {}
  const minItems = listMeta.minItems || 1
  const maxItems = listMeta.maxItems || 99
  const addText = listMeta.addButtonText || msg.listAddDefault
  const removable = listMeta.removable !== false
  const disabled = !!(field && field.disabled) || !!item.disabled

  const rows = Array.isArray(field?.value) ? field.value : [{}]
  const [expanded, setExpanded] = useState<Record<number, boolean>>({})

  const updateRow = (rowIdx: number, key: string, val: any) => {
    const next = rows.map((row: any, i: number) =>
      i === rowIdx ? { ...row, [key]: val } : row,
    )
    if (onChange) onChange(next, 'list')
  }

  const addRow = () => {
    if (rows.length >= maxItems) return
    const next = [...rows, {}]
    if (onChange) onChange(next, 'list')
  }

  const removeRow = (rowIdx: number) => {
    if (rows.length <= minItems) return
    const next = rows.filter((_: any, i: number) => i !== rowIdx)
    if (onChange) onChange(next, 'list')
  }

  const toggleExpand = (idx: number) => {
    setExpanded((prev) => ({ ...prev, [idx]: !prev[idx] }))
  }

  return (
    <div>
      {subItems.length === 0 ? (
        <div style={{ fontSize: 12, color: 'var(--td-text-color-placeholder, rgba(0, 0, 0, 0.4))' }}>
          {msg.listNoSubItems}
        </div>
      ) : (
        rows.map((row: any, ri: number) => (
          <div
            key={ri}
            style={{
              marginBottom: 10,
              border: '1px solid var(--td-component-stroke, #E7E7E7)',
              borderRadius: 'var(--td-radius-large, 9px)',
              background: 'var(--td-bg-color-container, #FFFFFF)',
              overflow: 'hidden',
            }}
          >
            <div
              onClick={() => toggleExpand(ri)}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '10px 12px',
                cursor: 'pointer',
                background: 'var(--td-bg-color-page, #F3F3F3)',
                fontSize: 13,
                color: 'var(--td-text-color-secondary, rgba(0, 0, 0, 0.6))',
              }}
            >
              <span>
                #{ri + 1} {row[subItems[0]?.key] ? `- ${row[subItems[0]?.key]}` : ''}
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                {removable && rows.length > minItems && !disabled && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      removeRow(ri)
                    }}
                    style={{
                      border: 0,
                      background: 'transparent',
                      padding: 0,
                      fontSize: 12,
                      color: 'var(--td-error-color, #D54941)',
                      cursor: 'pointer',
                    }}
                  >
                    {msg.delete}
                  </button>
                )}
                <span
                  style={{
                    transform: expanded[ri] ? 'rotate(180deg)' : 'none',
                    transition: 'transform 0.2s',
                  }}
                >
                  ▾
                </span>
              </div>
            </div>

            {expanded[ri] !== false && (
              <div style={{ padding: '4px 12px' }}>
                {subItems.map((sub: any, si: number) => {
                  const subField = { value: row[sub.key], disabled: sub.disabled }
                  const handleSubChange = (val: any) => updateRow(ri, sub.key, val)

                  return (
                    <div
                      key={sub.key}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        padding: '10px 0',
                        borderBottom:
                          si === subItems.length - 1
                            ? 'none'
                            : '1px solid var(--td-component-stroke, #E7E7E7)',
                        gap: 8,
                      }}
                    >
                      <span
                        style={{
                          width: 84,
                          flexShrink: 0,
                          fontSize: 15,
                          color: 'var(--td-text-color-primary, rgba(0, 0, 0, 0.9))',
                          textAlign: 'left',
                        }}
                      >
                        {sub.required && (
                          <span style={{ color: 'var(--td-error-color, #D54941)', marginRight: 2 }}>
                            *
                          </span>
                        )}
                        {sub.label || sub.key}
                      </span>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        {sub.type === 'select' || sub.type === 'cascader' ? (
                          <SelectControl item={sub} field={subField} onChange={handleSubChange} />
                        ) : sub.type === 'date' || sub.type === 'dateRange' ? (
                          <DateControl item={sub} field={subField} onChange={handleSubChange} />
                        ) : sub.type === 'switch' ? (
                          <SwitchControl item={sub} field={subField} onChange={handleSubChange} />
                        ) : sub.type === 'radioGroup' || sub.type === 'checkboxGroup' ? (
                          <ChoiceGroupControl item={sub} field={subField} onChange={handleSubChange} />
                        ) : sub.type === 'stepper' ? (
                          <StepperControl item={sub} field={subField} onChange={handleSubChange} />
                        ) : sub.type === 'rate' ? (
                          <RateControl item={sub} field={subField} onChange={handleSubChange} />
                        ) : (
                          <InputControl item={{ ...sub }} field={subField} onChange={handleSubChange} />
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        ))
      )}

      {!disabled && rows.length < maxItems && (
        <button
          type="button"
          onClick={addRow}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4,
            border: 0,
            background: 'transparent',
            fontSize: 14,
            fontWeight: 500,
            color: 'var(--td-brand-color, var(--fs-color-primary, #0052D9))',
            cursor: 'pointer',
            padding: '6px 0',
          }}
        >
          <span>{addText}</span>
        </button>
      )}
    </div>
  )
}
