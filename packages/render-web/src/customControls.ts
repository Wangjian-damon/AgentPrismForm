/**
 * React 18 Web/WebView 自定义控件覆写与扩展契约（零外部依赖）：
 * 允许宿主按优先级覆写内置控件或注册全新业务控件类型：
 *   1) item.key（精确替换单个字段）
 *   2) item.type（替换某类控件或注册新 type，如 Ant Design / Shadcn / 业务自定义组件）
 *   3) item.render / item.props.customControl（显式组件名绑定）
 */
import type React from 'react'
import type { FormWebHostHandlers } from './hostHandlersTypes'

export interface WebCustomControlProps {
  item: any
  field: any
  value: any
  disabled: boolean
  readOnly: boolean
  errMsg: string
  formCore?: any
  hostHandlers: FormWebHostHandlers | null
  onChange: (value: any, eventType?: string, extraFields?: Record<string, any>) => void
  onFocus: () => void
  onBlur: () => void
}

export type WebCustomControlsMap = Record<string, React.ComponentType<WebCustomControlProps>>

export type WebRenderControlFn = (ctx: WebCustomControlProps) => React.ReactNode | undefined

export function resolveWebCustomControl(
  customControls: WebCustomControlsMap | null | undefined,
  item: { key?: string; type?: string; render?: unknown; props?: Record<string, any> } | null | undefined,
): React.ComponentType<WebCustomControlProps> | null {
  if (!customControls || !item) return null
  if (item.key && customControls[item.key]) return customControls[item.key]
  if (item.type && customControls[item.type]) return customControls[item.type]
  const renderName = typeof item.render === 'string' ? item.render : ''
  if (renderName && customControls[renderName]) return customControls[renderName]
  const propName = typeof item.props?.customControl === 'string' ? item.props.customControl : ''
  if (propName && customControls[propName]) return customControls[propName]
  return null
}
