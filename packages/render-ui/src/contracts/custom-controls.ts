/**
 * Vue Modern UI 自定义控件覆写与扩展契约（零外部依赖）：
 * 允许宿主按优先级覆写内置控件或注册全新业务控件类型：
 *   1) item.key（精确替换单个字段，例如仅替换 company_name）
 *   2) item.type（替换某类控件，例如将全部 date 换为 Element Plus / Vant，或新增 type: "deptPicker"）
 *   3) item.render / item.props.customControl（兼容显式组件名绑定）
 */
import type { FormCore, FormItem } from '@agentprismform/core'
import type { FormUiHostHandlers } from './host-handlers'
import type { ModernLocale } from './i18n'

export interface ModernCustomControlProps {
  item: FormItem
  field: any
  value: any
  modelValue: any
  disabled: boolean
  readonly: boolean
  errMsg: string
  locale: ModernLocale
  formCore: FormCore
  hostHandlers: FormUiHostHandlers | null
  onChange: (value: any, eventType?: string) => void
  onBlur: (value?: any) => void
}

export type ModernCustomControlsMap = Record<string, any>

export function resolveCustomControl(
  customControls: ModernCustomControlsMap | null | undefined,
  item: { key?: string; type?: string; render?: unknown; props?: Record<string, any> } | null | undefined,
): any | null {
  if (!customControls || !item) return null
  if (item.key && customControls[item.key]) return customControls[item.key]
  if (item.type && customControls[item.type]) return customControls[item.type]
  const renderName = typeof item.render === 'string' ? item.render : ''
  if (renderName && customControls[renderName]) return customControls[renderName]
  const propName = typeof item.props?.customControl === 'string' ? item.props.customControl : ''
  if (propName && customControls[propName]) return customControls[propName]
  return null
}
