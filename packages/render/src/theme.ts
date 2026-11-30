// ═══════════════════════════════════════════════════════════════
// FormTheme — 表单主题类型定义 + 默认值 + CSS 变量工具
// 
// 所有渲染层（form-render-*）统一消费此类型，form-studio 编辑器
// 的主题面板直接编辑 FormTheme 实例。
// ═══════════════════════════════════════════════════════════════

import {
  FORM_MAX_WIDTH,
  LABEL_WIDTH,
  ITEM_GAP,
  ITEM_PADDING_Y,
  ITEM_PADDING_X,
  ITEM_MIN_HEIGHT,
  GROUP_MARGIN_Y,
  GROUP_MARGIN_X,
  GROUP_RADIUS,
  FONT_SIZE_GROUP,
  FONT_SIZE_LABEL,
  FONT_SIZE_VALUE,
  COLOR_BG_START,
  COLOR_BG_END,
  COLOR_CARD_BG,
  COLOR_LABEL,
  COLOR_VALUE,
  COLOR_PLACEHOLDER,
  COLOR_ERROR,
  COLOR_DIVIDER,
  COLOR_ICON,
  COLOR_PRIMARY,
  COLOR_GROUP_TITLE,
} from './constants'

// ─── 主题类型 ─────────────────────────────────────────────────

export interface FormTheme {
  /** 表单容器 */
  container: {
    maxWidth: number
    background: string
  }
  /** 分组卡片 */
  group: {
    marginY: number
    marginX: number
    radius: number
    title: {
      fontSize: number
      color: string
    }
  }
  /** 标签 */
  label: {
    position: 'top' | 'left'
    width: number
    fontSize: number
    color: string
    requiredColor: string
  }
  /** 控件 */
  control: {
    height: number
    radius: number
    borderColor: string
    fontSize: number
    color: string
    placeholderColor: string
    disabledBg: string
    disabledColor: string
  }
  /** 间距 */
  spacing: {
    itemGap: number
    itemPaddingY: number
    itemPaddingX: number
    itemMinHeight: number
  }
  /** 颜色 */
  colors: {
    primary: string
    error: string
    errorBg: string
    success: string
    containerBg: string
    cardBg: string
    divider: string
    icon: string
  }
}

// ─── 默认主题 — 以 constants.ts 为基准 ────────────────────────

export const defaultFormTheme: FormTheme = {
  container: {
    maxWidth: FORM_MAX_WIDTH,
    background: `linear-gradient(180deg, ${COLOR_BG_START} 0%, ${COLOR_BG_END} 100%)`,
  },
  group: {
    marginY: GROUP_MARGIN_Y,
    marginX: GROUP_MARGIN_X,
    radius: GROUP_RADIUS,
    title: {
      fontSize: FONT_SIZE_GROUP,
      color: COLOR_GROUP_TITLE,
    },
  },
  label: {
    position: 'left',
    width: LABEL_WIDTH,
    fontSize: FONT_SIZE_LABEL,
    color: COLOR_LABEL,
    requiredColor: COLOR_ERROR,
  },
  control: {
    height: 32,
    radius: 4,
    borderColor: '#d9d9d9',
    fontSize: FONT_SIZE_VALUE,
    color: COLOR_VALUE,
    placeholderColor: COLOR_PLACEHOLDER,
    disabledBg: '#f5f5f5',
    disabledColor: '#999',
  },
  spacing: {
    itemGap: ITEM_GAP,
    itemPaddingY: ITEM_PADDING_Y,
    itemPaddingX: ITEM_PADDING_X,
    itemMinHeight: ITEM_MIN_HEIGHT,
  },
  colors: {
    primary: COLOR_PRIMARY,
    error: COLOR_ERROR,
    errorBg: '#FFF2F0',
    success: '#52c41a',
    containerBg: '#f5f5f5',
    cardBg: COLOR_CARD_BG,
    divider: COLOR_DIVIDER,
    icon: COLOR_ICON,
  },
}

/** TDesign Mobile 预设主题（对齐 TDesign 移动端令牌） */
export const tdesignMobileTheme: FormTheme = {
  container: {
    maxWidth: FORM_MAX_WIDTH,
    background: '#F3F3F3',
  },
  group: {
    marginY: 8,
    marginX: 12,
    radius: 9,
    title: {
      fontSize: 14,
      color: 'rgba(0, 0, 0, 0.6)',
    },
  },
  label: {
    position: 'left',
    width: 96,
    fontSize: 16,
    color: 'rgba(0, 0, 0, 0.9)',
    requiredColor: '#D54941',
  },
  control: {
    height: 24,
    radius: 6,
    borderColor: '#E7E7E7',
    fontSize: 16,
    color: 'rgba(0, 0, 0, 0.9)',
    placeholderColor: 'rgba(0, 0, 0, 0.4)',
    disabledBg: 'transparent',
    disabledColor: 'rgba(0, 0, 0, 0.26)',
  },
  spacing: {
    itemGap: 8,
    itemPaddingY: 16,
    itemPaddingX: 16,
    itemMinHeight: 56,
  },
  colors: {
    primary: '#0052D9',
    error: '#D54941',
    errorBg: 'transparent',
    success: '#2BA471',
    containerBg: '#F3F3F3',
    cardBg: '#FFFFFF',
    divider: '#E7E7E7',
    icon: 'rgba(0, 0, 0, 0.4)',
  },
}

// ─── 预置主题（仅覆盖品牌色与错误色，保持 TDesign 布局结构） ───

export const bankRedTheme: FormTheme = {
  ...tdesignMobileTheme,
  colors: {
    ...tdesignMobileTheme.colors,
    primary: '#C41E3A',
    error: '#D54941',
  },
  label: {
    ...tdesignMobileTheme.label,
    requiredColor: '#D54941',
  },
}

export const govDarkTheme: FormTheme = {
  ...tdesignMobileTheme,
  colors: {
    ...tdesignMobileTheme.colors,
    primary: '#1A365D',
    error: '#C53030',
  },
  label: {
    ...tdesignMobileTheme.label,
    requiredColor: '#C53030',
  },
}

// ─── 品牌色色阶派生 ──────────────────────────────────────────

function parseHexRgb(color: string): [number, number, number] | null {
  const m = color.trim().match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i)
  if (!m) return null
  const hex = m[1].length === 3
    ? m[1].split('').map((c) => c + c).join('')
    : m[1]
  return [
    parseInt(hex.slice(0, 2), 16),
    parseInt(hex.slice(2, 4), 16),
    parseInt(hex.slice(4, 6), 16),
  ]
}

function mixRgb(a: [number, number, number], b: [number, number, number], weightB: number): string {
  const wA = 1 - weightB
  const toHex = (n: number) => Math.round(n).toString(16).padStart(2, '0')
  return `#${toHex(a[0] * wA + b[0] * weightB)}${toHex(a[1] * wA + b[1] * weightB)}${toHex(a[2] * wA + b[2] * weightB)}`
}

/** 从品牌主色派生 TDesign 浅底 / 按压 / 禁用色阶 */
function deriveBrandScale(primary: string) {
  const rgb = parseHexRgb(primary)
  if (!rgb) {
    return {
      light: `color-mix(in srgb, ${primary} 10%, #ffffff)`,
      active: `color-mix(in srgb, ${primary} 80%, #000000)`,
      disabled: `color-mix(in srgb, ${primary} 35%, #ffffff)`,
    }
  }
  return {
    light: mixRgb(rgb, [255, 255, 255], 0.9),
    active: mixRgb(rgb, [0, 0, 0], 0.2),
    disabled: mixRgb(rgb, [255, 255, 255], 0.65),
  }
}

// ─── 主题 → CSS 变量 ──────────────────────────────────────────

export interface ThemeCssVars {
  '--fs-container-max-width': string
  '--fs-container-bg': string
  '--fs-group-margin-y': string
  '--fs-group-margin-x': string
  '--fs-group-radius': string
  '--fs-group-title-font-size': string
  '--fs-group-title-color': string
  '--fs-label-position': string
  '--fs-label-width': string
  '--fs-label-font-size': string
  '--fs-label-color': string
  '--fs-label-required-color': string
  '--fs-control-height': string
  '--fs-control-radius': string
  '--fs-control-border-color': string
  '--fs-control-font-size': string
  '--fs-control-color': string
  '--fs-control-placeholder-color': string
  '--fs-control-disabled-bg': string
  '--fs-control-disabled-color': string
  '--fs-spacing-item-gap': string
  '--fs-spacing-item-padding-y': string
  '--fs-spacing-item-padding-x': string
  '--fs-spacing-item-min-height': string
  '--fs-color-primary': string
  '--fs-color-error': string
  '--fs-color-error-bg': string
  '--fs-color-success': string
  '--fs-color-container-bg': string
  '--fs-color-card-bg': string
  '--fs-color-divider': string
  '--fs-color-icon': string
  '--td-brand-color': string
  '--td-brand-color-light': string
  '--td-brand-color-active': string
  '--td-brand-color-disabled': string
  '--td-error-color': string
  '--td-warning-color': string
  '--td-success-color': string
  '--td-text-color-primary': string
  '--td-text-color-secondary': string
  '--td-text-color-placeholder': string
  '--td-text-color-disabled': string
  '--td-bg-color-page': string
  '--td-bg-color-container': string
  '--td-component-stroke': string
  '--td-font-size-body-large': string
  '--td-font-size-body-small': string
  '--td-radius-default': string
  '--td-radius-large': string
}

/** 将 FormTheme 展平为 CSS 变量键值对（px 单位自动补全），同时桥接 --td-* 令牌 */
export function themeToCssVars(theme: FormTheme): ThemeCssVars {
  const px = (v: number) => `${v}px`
  const brand = deriveBrandScale(theme.colors.primary)
  return {
    '--fs-container-max-width': px(theme.container.maxWidth),
    '--fs-container-bg': theme.container.background,
    '--fs-group-margin-y': px(theme.group.marginY),
    '--fs-group-margin-x': px(theme.group.marginX),
    '--fs-group-radius': px(theme.group.radius),
    '--fs-group-title-font-size': px(theme.group.title.fontSize),
    '--fs-group-title-color': theme.group.title.color,
    '--fs-label-position': theme.label.position,
    '--fs-label-width': px(theme.label.width),
    '--fs-label-font-size': px(theme.label.fontSize),
    '--fs-label-color': theme.label.color,
    '--fs-label-required-color': theme.label.requiredColor,
    '--fs-control-height': px(theme.control.height),
    '--fs-control-radius': px(theme.control.radius),
    '--fs-control-border-color': theme.control.borderColor,
    '--fs-control-font-size': px(theme.control.fontSize),
    '--fs-control-color': theme.control.color,
    '--fs-control-placeholder-color': theme.control.placeholderColor,
    '--fs-control-disabled-bg': theme.control.disabledBg,
    '--fs-control-disabled-color': theme.control.disabledColor,
    '--fs-spacing-item-gap': px(theme.spacing.itemGap),
    '--fs-spacing-item-padding-y': px(theme.spacing.itemPaddingY),
    '--fs-spacing-item-padding-x': px(theme.spacing.itemPaddingX),
    '--fs-spacing-item-min-height': px(theme.spacing.itemMinHeight),
    '--fs-color-primary': theme.colors.primary,
    '--fs-color-error': theme.colors.error,
    '--fs-color-error-bg': theme.colors.errorBg,
    '--fs-color-success': theme.colors.success,
    '--fs-color-container-bg': theme.colors.containerBg,
    '--fs-color-card-bg': theme.colors.cardBg,
    '--fs-color-divider': theme.colors.divider,
    '--fs-color-icon': theme.colors.icon,
    '--td-brand-color': theme.colors.primary,
    '--td-brand-color-light': brand.light,
    '--td-brand-color-active': brand.active,
    '--td-brand-color-disabled': brand.disabled,
    '--td-error-color': theme.colors.error,
    '--td-warning-color': '#ED7B2F',
    '--td-success-color': theme.colors.success,
    '--td-text-color-primary': theme.control.color,
    '--td-text-color-secondary': 'rgba(0, 0, 0, 0.6)',
    '--td-text-color-placeholder': theme.control.placeholderColor,
    '--td-text-color-disabled': theme.control.disabledColor,
    '--td-bg-color-page': theme.colors.containerBg,
    '--td-bg-color-container': theme.colors.cardBg,
    '--td-component-stroke': theme.colors.divider,
    '--td-font-size-body-large': '16px',
    '--td-font-size-body-small': '12px',
    '--td-radius-default': px(theme.control.radius),
    '--td-radius-large': px(theme.group.radius),
  }
}