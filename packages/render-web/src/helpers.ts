import type { FormItem, OptionItem } from '@agentprismform/core'

// 控件类型 → 是否展示右侧箭头/图标
export function getRightIcon(type: string): 'arrow' | 'location' | 'search' | null {
  switch (type) {
    case 'select': case 'cascader': case 'address': case 'address5':
    case 'addressPinyin': case 'date': case 'dateRange':
      return 'arrow'
    case 'search':
      return 'search'
    default:
      return null
  }
}

// 是否隐藏左侧标签
export function shouldHideLabel(item: FormItem): boolean {
  return item.type === 'task' || item.type === 'agreement' || item.type === 'list' || !item.label
}

// 过滤可见项
export function filterVisibleItems(
  items: FormItem[],
  fields: Record<string, { visible?: boolean }>,
): FormItem[] {
  return items.filter((item) => {
    const f = fields[item.key]
    return !f || f.visible !== false
  })
}

// 初始化 options（initOptions 或 props.options）
export function getOptions(item: FormItem): OptionItem[] {
  if (item.initOptions && item.initOptions.length) return item.initOptions
  const opts = (item.props as any)?.options
  if (Array.isArray(opts)) return opts
  return []
}

// list 子表单的字段模板
export function getSubItems(item: FormItem): FormItem[] {
  if (Array.isArray(item.subItems)) return item.subItems
  return []
}

// 通过 props 提取字段的 placeholder / maxlength 等
export function getPlaceholder(item: FormItem): string {
  return item.placeholder || `请输入${item.label || ''}`
}