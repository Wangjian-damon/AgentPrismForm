import React, { useEffect, useState } from 'react'
import type { LabelPosition } from '@agentprismform/render'
import FormItem from './FormItem'
import { isWebFieldFilled, type WebModernSkin } from '../modernSkin'
import type { WebTelemetryHandler } from '../inputExperience'
import type { WebCustomControlsMap, WebRenderControlFn } from '../customControls'
import { useWebMessages } from '../i18n'

interface FormGroupProps {
  group: any
  fields: Record<string, any>
  onFieldChange?: (payload: { key: string; value: any; eventType?: string }) => void
  selectedKey?: string | null
  onSelect?: (key: string) => void
  themeLabelPosition?: LabelPosition
  formCore?: any
  skin?: WebModernSkin
  collapsible?: boolean
  showTrustBar?: boolean
  readOnly?: boolean
  onTelemetry?: WebTelemetryHandler
  customControls?: WebCustomControlsMap
  renderControl?: WebRenderControlFn
}

export default function FormGroup({
  group,
  fields,
  onFieldChange,
  selectedKey,
  onSelect,
  themeLabelPosition,
  formCore,
  skin = 'tdesign',
  collapsible = false,
  showTrustBar = false,
  readOnly = false,
  onTelemetry,
  customControls,
  renderControl,
}: FormGroupProps) {
  const msg = useWebMessages()
  const items = group.items || []
  const isModern = skin !== 'tdesign'
  const [collapsed, setCollapsed] = useState(false)

  const visibleItems = items.filter((item: any) => {
    const f = fields[item.key]
    return typeof f?.visible === 'boolean' ? f.visible : item.visible !== false
  })
  const filledCount = visibleItems.filter((it: any) => isWebFieldFilled(fields[it.key]?.value)).length
  const errorCount = visibleItems.filter((it: any) => Boolean(fields[it.key]?.errMsg)).length

  useEffect(() => {
    if (errorCount > 0 && collapsed) setCollapsed(false)
  }, [errorCount, collapsed])

  useEffect(() => {
    if (!collapsible && collapsed) setCollapsed(false)
  }, [collapsible, collapsed])

  // 运行态自动隐藏空分组（如 schema-init 默认的空白 group_basic），编辑器选中态保留空卡片占位
  if (!onSelect && visibleItems.length === 0) return null

  return (
    <div
      data-group-key={group.key}
      style={{ margin: `0 var(--fs-group-margin-x, 16px) var(--fs-group-margin-y, 12px)` }}
    >
      {showTrustBar && (
        <div
          data-testid="web-modern-trust-bar"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            padding: '7px 12px',
            marginBottom: 10,
            borderRadius: 10,
            background: 'var(--fs-brand-soft, #E6F4FF)',
            color: 'var(--fs-brand, #1677FF)',
            fontSize: 12,
            lineHeight: '16px',
          }}
        >
          <span>{msg.trustBarText}</span>
        </div>
      )}

      {(group.title || collapsible) && (
        <div
          data-group-title-layout={themeLabelPosition === 'top' ? 'vertical' : 'horizontal'}
          onClick={collapsible ? () => setCollapsed((c) => !c) : undefined}
          style={{
            padding: '12px 0 8px',
            display: 'flex',
            flexDirection: themeLabelPosition === 'top' && !isModern ? 'column' : 'row',
            alignItems: themeLabelPosition === 'top' && !isModern ? 'flex-start' : 'center',
            justifyContent: 'space-between',
            gap: themeLabelPosition === 'top' ? 4 : 8,
            fontSize: 'var(--fs-group-title-font-size, 14px)',
            color: 'var(--fs-group-title-color, var(--td-text-color-secondary, rgba(0, 0, 0, 0.6)))',
            lineHeight: '22px',
            fontWeight: isModern ? 600 : 400,
            cursor: collapsible ? 'pointer' : 'default',
            userSelect: collapsible ? 'none' : undefined,
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <span>{group.title || msg.defaultGroupTitle}</span>
            {errorCount > 0 && isModern ? (
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 600,
                  padding: '1px 6px',
                  borderRadius: 999,
                  background: '#FEF2F2',
                  color: '#DC2626',
                }}
              >
                {msg.groupErrorBadge(errorCount)}
              </span>
            ) : null}
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            {group.description ? (
              <span style={{ fontSize: 12, color: 'var(--td-text-color-placeholder, rgba(0, 0, 0, 0.4))' }}>
                {group.description}
              </span>
            ) : null}
            {isModern && visibleItems.length > 0 ? (
              <span
                style={{
                  fontSize: 11,
                  padding: '1px 7px',
                  borderRadius: 999,
                  background:
                    filledCount === visibleItems.length ? '#ECFDF5' : 'rgba(15, 23, 42, 0.05)',
                  color: filledCount === visibleItems.length ? '#059669' : '#64748B',
                }}
              >
                {filledCount}/{visibleItems.length}
              </span>
            ) : null}
            {collapsible ? (
              <span
                aria-hidden="true"
                style={{
                  fontSize: 13,
                  color: '#94A3B8',
                  transform: collapsed ? 'rotate(-90deg)' : 'rotate(0deg)',
                  transition: 'transform 0.16s ease',
                  display: 'inline-block',
                }}
              >
                ▾
              </span>
            ) : null}
          </span>
        </div>
      )}

      {!collapsed && (
        <div
          style={{
            background: 'var(--fs-color-card-bg, var(--td-bg-color-container, #fff))',
            borderRadius: 'var(--fs-group-radius, var(--td-radius-large, 9px))',
            border: isModern ? 'var(--fs-card-border, 1px solid rgba(15, 23, 42, 0.06))' : undefined,
            boxShadow: isModern ? 'var(--fs-card-shadow, 0 2px 12px rgba(15, 23, 42, 0.035))' : undefined,
            overflow: 'hidden',
          }}
        >
          {items.length === 0 ? (
            <div style={{ padding: '20px 16px', textAlign: 'center', color: 'var(--td-text-color-placeholder, rgba(0, 0, 0, 0.4))', fontSize: 12 }}>
              {msg.emptyGroupText}
            </div>
          ) : (
            items.map((item: any, i: number) => {
              const field = fields[item.key]
              return (
                <FormItem
                  key={item.key || i}
                  item={item}
                  field={field}
                  onFieldChange={onFieldChange}
                  isLast={i === items.length - 1}
                  selected={selectedKey === item.key}
                  onSelect={onSelect}
                  themeLabelPosition={themeLabelPosition}
                  formCore={formCore}
                  readOnly={readOnly}
                  onTelemetry={onTelemetry}
                  customControls={customControls}
                  renderControl={renderControl}
                />
              )
            })
          )}
        </div>
      )}
    </div>
  )
}
