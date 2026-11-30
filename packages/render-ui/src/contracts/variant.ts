/**
 * AppearanceVariant — 用配置对象表达真机 workaround / 布局差异。
 * 禁止再用 `appearance === 'credit-confirmation'` 字符串门控。
 */
export interface NativeWorkarounds {
  /** 延迟同步原生 input 值，避免合成事件竞态 */
  deferNative?: boolean
  /** 编辑中锁定高度，避免键盘弹起时跳动 */
  heightLock?: boolean
  /** 搜索框编辑态特殊处理 */
  searchEditingGuard?: boolean
}

export interface AppearanceVariant {
  /** 变体 id（语义名，非品牌场景字符串） */
  id: string
  /** 真机 workaround 开关 */
  native?: NativeWorkarounds
  /** 是否显示分组 title */
  showGroupTitle?: boolean
  /** 是否渲染 warningMsg（与 errMsg 并列） */
  showWarningMsg?: boolean
}

/** 默认变体：无特判门控 */
export const DEFAULT_VARIANT: AppearanceVariant = {
  id: 'default',
  native: {},
  showGroupTitle: true,
  showWarningMsg: true,
}

/**
 * 从历史 appearance 字符串解析变体（迁移桥，lab 内新代码应直接传 AppearanceVariant）。
 * 不把品牌名写进运行时分支条件以外的逻辑。
 */
export function resolveVariantFromLegacyAppearance(
  appearance?: string | null,
): AppearanceVariant {
  if (appearance === 'credit-confirmation') {
    return {
      id: 'credit-confirmation',
      native: {
        deferNative: true,
        heightLock: true,
        searchEditingGuard: true,
      },
      showGroupTitle: true,
      showWarningMsg: true,
    }
  }
  return { ...DEFAULT_VARIANT }
}

/** 是否启用某项 native workaround */
export function isNativeEnabled(
  variant: AppearanceVariant,
  key: keyof NativeWorkarounds,
): boolean {
  return Boolean(variant.native?.[key])
}
