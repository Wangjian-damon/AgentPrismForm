/**
 * React Web 端 Modern Render 扩展包皮肤令牌与长表单进度契约。
 * 与 packages/form-render-ui/src/contracts/modern-theme.ts 保持完全一致的 Token 语义，
 * 默认 skin='tdesign' 零破坏兼容既有 FormStudio 与 Playwright 回归。
 */

export type WebModernSkin = 'tdesign' | 'fin-minimal' | 'clean-outline' | 'bank-card'
export type WebFormMode = 'flat' | 'collapsible' | 'step'

export interface WebModernThemeOverride {
  brandColor?: string
  brandSoft?: string
  cardRadius?: string
  showTrustBar?: boolean
  density?: 'comfortable' | 'compact'
}

export interface WebModernSkinMeta {
  id: Exclude<WebModernSkin, 'tdesign'>
  name: string
  shortName: string
  defaultLabelPosition: 'top' | 'left'
  showTrustBar?: boolean
}

export const WEB_MODERN_SKIN_LIST: WebModernSkinMeta[] = [
  {
    id: 'fin-minimal',
    name: 'A · 现代金融极简风',
    shortName: 'A 金融极简',
    defaultLabelPosition: 'top',
  },
  {
    id: 'clean-outline',
    name: 'B · 极简线框高效风',
    shortName: 'B 极简线框',
    defaultLabelPosition: 'top',
  },
  {
    id: 'bank-card',
    name: 'C · 国民银行卡片风',
    shortName: 'C 国民银行',
    defaultLabelPosition: 'left',
    showTrustBar: true,
  },
]

function hexToRgba(hex: string, alpha: number): string {
  const m = hex.trim().match(/^#([0-9a-fA-F]{6})$/)
  if (!m) return `rgba(15, 82, 186, ${alpha})`
  const n = parseInt(m[1], 16)
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`
}

export function resolveWebModernCssVars(
  skin: WebModernSkin = 'tdesign',
  override?: WebModernThemeOverride | null,
): Record<string, string> {
  if (!skin || skin === 'tdesign') return {}

  const presets: Record<Exclude<WebModernSkin, 'tdesign'>, Record<string, string>> = {
    'fin-minimal': {
      '--fs-container-bg': '#F5F6FA',
      '--fs-color-card-bg': '#FFFFFF',
      '--fs-group-radius': '16px',
      '--fs-card-border': '1px solid rgba(15, 23, 42, 0.06)',
      '--fs-card-shadow': '0 2px 12px rgba(15, 23, 42, 0.035)',
      '--td-brand-color': '#0F52BA',
      '--fs-color-primary': '#0F52BA',
      '--fs-brand': '#0F52BA',
      '--fs-brand-soft': '#EEF4FF',
      '--fs-color-divider': 'rgba(15, 23, 42, 0.07)',
      '--td-component-stroke': 'rgba(15, 23, 42, 0.07)',
      '--fs-label-font-size': '13px',
      '--fs-label-color': '#475569',
      '--fs-spacing-item-padding-y': '14px',
      '--fs-spacing-item-min-height': '52px',
    },
    'clean-outline': {
      '--fs-container-bg': '#F8FAFC',
      '--fs-color-card-bg': '#FFFFFF',
      '--fs-group-radius': '12px',
      '--fs-card-border': '1px solid #E2E8F0',
      '--fs-card-shadow': '0 1px 2px rgba(15, 23, 42, 0.04)',
      '--td-brand-color': '#2563EB',
      '--fs-color-primary': '#2563EB',
      '--fs-brand': '#2563EB',
      '--fs-brand-soft': '#EFF6FF',
      '--fs-color-divider': '#F1F5F9',
      '--td-component-stroke': '#F1F5F9',
      '--fs-label-font-size': '13px',
      '--fs-label-color': '#3F3F46',
      '--fs-spacing-item-padding-y': '11px',
      '--fs-spacing-item-min-height': '48px',
    },
    'bank-card': {
      '--fs-container-bg': '#F4F5F7',
      '--fs-color-card-bg': '#FFFFFF',
      '--fs-group-radius': '14px',
      '--fs-card-border': '1px solid rgba(0, 0, 0, 0.04)',
      '--fs-card-shadow': '0 2px 8px rgba(0, 0, 0, 0.03)',
      '--td-brand-color': '#1677FF',
      '--fs-color-primary': '#1677FF',
      '--fs-brand': '#1677FF',
      '--fs-brand-soft': '#E6F4FF',
      '--fs-color-divider': '#F0F1F3',
      '--td-component-stroke': '#F0F1F3',
      '--fs-label-font-size': '15px',
      '--fs-label-color': '#111827',
      '--fs-spacing-item-padding-y': '14px',
      '--fs-spacing-item-min-height': '54px',
    },
  }

  const vars: Record<string, string> = { ...presets[skin] }
  if (override?.brandColor && override.brandColor.trim()) {
    const c = override.brandColor.trim()
    vars['--td-brand-color'] = c
    vars['--fs-color-primary'] = c
    vars['--fs-brand'] = c
    vars['--fs-brand-soft'] = override.brandSoft || hexToRgba(c, 0.09)
  }
  if (override?.cardRadius) {
    vars['--fs-group-radius'] = override.cardRadius
  }
  if (override?.density === 'compact') {
    vars['--fs-spacing-item-padding-y'] = '9px'
    vars['--fs-spacing-item-min-height'] = '44px'
  } else if (override?.density === 'comfortable') {
    vars['--fs-spacing-item-padding-y'] = '15px'
  }
  return vars
}

export function resolveWebShowTrustBar(
  skin: WebModernSkin = 'tdesign',
  override?: WebModernThemeOverride | null,
): boolean {
  if (typeof override?.showTrustBar === 'boolean') return override.showTrustBar
  return skin === 'bank-card'
}

export function isWebFieldFilled(v: unknown): boolean {
  if (v === true) return true
  if (Array.isArray(v)) return v.length > 0
  if (v && typeof v === 'object') {
    return Object.values(v as Record<string, unknown>).some(
      (x) => x !== undefined && x !== null && String(x).trim() !== '',
    )
  }
  if (typeof v === 'string') return v.trim() !== ''
  if (typeof v === 'number') return Number.isFinite(v)
  return false
}

export interface WebFormProgress {
  total: number
  filled: number
  percent: number
  requiredTotal: number
  requiredFilled: number
  firstMissingRequiredKey: string | null
}

export function computeWebFormProgress(
  groups: Array<{ items?: Array<{ key: string; visible?: boolean; required?: boolean; rules?: Array<{ type?: string }> }> }>,
  fields: Record<string, { value?: unknown; visible?: boolean } | undefined>,
): WebFormProgress {
  let total = 0
  let filled = 0
  let requiredTotal = 0
  let requiredFilled = 0
  let firstMissingRequiredKey: string | null = null

  for (const g of groups || []) {
    for (const item of g.items || []) {
      const f = fields?.[item.key]
      const isVis = typeof f?.visible === 'boolean' ? f.visible : item.visible !== false
      if (!isVis) continue
      total += 1
      const ok = isWebFieldFilled(f?.value)
      if (ok) filled += 1
      const isReq =
        item.required === true ||
        (Array.isArray(item.rules) && item.rules.some((r) => r?.type === 'required'))
      if (isReq) {
        requiredTotal += 1
        if (ok) requiredFilled += 1
        else if (!firstMissingRequiredKey) firstMissingRequiredKey = item.key
      }
    }
  }
  return {
    total,
    filled,
    percent: total > 0 ? Math.round((filled / total) * 100) : 0,
    requiredTotal,
    requiredFilled,
    firstMissingRequiredKey,
  }
}
