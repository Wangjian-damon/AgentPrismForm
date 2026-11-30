// ═══════════════════════════════════════════════════════════════
// 右侧图标映射 — 控件类型 → 图标类型
// ═══════════════════════════════════════════════════════════════

/** 右侧图标类型 */
export type IconType = 'arrow' | 'location' | 'search' | null

/**
 * 根据控件类型返回右侧应展示的图标类型。
 * null 表示无图标。
 */
export function getRightIcon(type: string): IconType {
  switch (type) {
    case 'select':
    case 'cascader':
      return 'arrow'
    case 'address':
    case 'address5':
    case 'addressPinyin':
      return 'location'
    case 'search':
      return 'search'
    default:
      return null
  }
}
