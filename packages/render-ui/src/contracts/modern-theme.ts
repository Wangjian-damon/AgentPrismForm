/**
 * 跨端共享的 Modern Render 主题令牌与长表单进度契约（零框架依赖，供 Vue / React / 小程序共用）。
 */

export type ModernShellSkin = 'fin-minimal' | 'clean-outline' | 'bank-card'

export interface ModernThemeOverride {
  /** 覆盖品牌主色（例如合作银行主色 #C41E3A / #0B3D91 / #059669） */
  brandColor?: string
  /** 覆盖品牌浅底色（省略时自动按 brandColor 生成透明浅底） */
  brandSoft?: string
  /** 覆盖卡片圆角（如 '12px' | '16px' | '20px'） */
  cardRadius?: string
  /** 强制显隐银行级加密信任背书条 */
  showTrustBar?: boolean
  /** 布局密度：comfortable（舒适）| compact（紧凑，适合 B 端尽调长表） */
  density?: 'comfortable' | 'compact'
}

export interface ModernSkinDefinition {
  id: ModernShellSkin
  name: string
  shortName: string
  tagline: string
  inspiration: string
  defaultLabelAlign: 'top' | 'left'
  showTrustBar?: boolean
  vars: Record<string, string>
}

export interface BrandThemePreset {
  id: string
  label: string
  brandColor: string
  brandSoft: string
}

export const BRAND_THEME_PRESETS: BrandThemePreset[] = [
  { id: 'default', label: '金融蓝', brandColor: '#0F52BA', brandSoft: '#EEF4FF' },
  { id: 'bank-red', label: '银行红', brandColor: '#C81E32', brandSoft: '#FEF2F2' },
  { id: 'gov-navy', label: '政务深蓝', brandColor: '#1E3A8A', brandSoft: '#EFF6FF' },
  { id: 'emerald', label: '普惠青绿', brandColor: '#047857', brandSoft: '#ECFDF5' },
]

export const MODERN_SKINS: Record<ModernShellSkin, ModernSkinDefinition> = {
  'fin-minimal': {
    id: 'fin-minimal',
    name: 'A · 现代金融极简风',
    shortName: 'A 金融极简',
    tagline: '大留白、微标签上置、零折行、呼吸感卡片与底部抽屉',
    inspiration: 'Apple HIG Inset Grouped + Stripe / Wise',
    defaultLabelAlign: 'top',
    vars: {
      '--fs-page-bg': '#F5F6FA',
      '--fs-card-bg': '#FFFFFF',
      '--fs-card-radius': '16px',
      '--fs-card-border': '1px solid rgba(15, 23, 42, 0.06)',
      '--fs-card-shadow': '0 2px 12px rgba(15, 23, 42, 0.035)',
      '--fs-brand': '#0F52BA',
      '--fs-brand-soft': '#EEF4FF',
      '--fs-brand-ring': 'rgba(15, 82, 186, 0.14)',
      '--fs-error': '#DC2626',
      '--fs-error-soft': '#FEF2F2',
      '--fs-warning': '#D97706',
      '--fs-warning-soft': '#FFFBEB',
      '--fs-success': '#059669',
      '--fs-success-soft': '#ECFDF5',
      '--fs-text': '#0F172A',
      '--fs-text-sub': '#475569',
      '--fs-text-muted': '#94A3B8',
      '--fs-divider': 'rgba(15, 23, 42, 0.07)',
      '--fs-input-bg': 'transparent',
      '--fs-input-border': 'transparent',
      '--fs-input-radius': '0px',
      '--fs-field-py': '14px',
    },
  },
  'clean-outline': {
    id: 'clean-outline',
    name: 'B · 极简线框高效风',
    shortName: 'B 极简线框',
    tagline: '独立细框输入域 + 聚焦蓝环，高信息密度，PC/移动一致',
    inspiration: 'Stripe Elements + shadcn / Linear',
    defaultLabelAlign: 'top',
    vars: {
      '--fs-page-bg': '#F8FAFC',
      '--fs-card-bg': '#FFFFFF',
      '--fs-card-radius': '12px',
      '--fs-card-border': '1px solid #E2E8F0',
      '--fs-card-shadow': '0 1px 2px rgba(15, 23, 42, 0.04)',
      '--fs-brand': '#2563EB',
      '--fs-brand-soft': '#EFF6FF',
      '--fs-brand-ring': 'rgba(37, 99, 235, 0.16)',
      '--fs-error': '#DC2626',
      '--fs-error-soft': '#FEF2F2',
      '--fs-warning': '#D97706',
      '--fs-warning-soft': '#FFFBEB',
      '--fs-success': '#059669',
      '--fs-success-soft': '#ECFDF5',
      '--fs-text': '#09090B',
      '--fs-text-sub': '#3F3F46',
      '--fs-text-muted': '#A1A1AA',
      '--fs-divider': '#F1F5F9',
      '--fs-input-bg': '#FFFFFF',
      '--fs-input-border': '#CBD5E1',
      '--fs-input-radius': '8px',
      '--fs-field-py': '10px',
    },
  },
  'bank-card': {
    id: 'bank-card',
    name: 'C · 国民银行卡片风',
    shortName: 'C 国民银行',
    tagline: '左粗标右对齐、安全加密信任背书、大触控热区、零学习成本',
    inspiration: 'Vant 4 Inset + 招行 / 支付宝金融表单',
    defaultLabelAlign: 'left',
    showTrustBar: true,
    vars: {
      '--fs-page-bg': '#F4F5F7',
      '--fs-card-bg': '#FFFFFF',
      '--fs-card-radius': '14px',
      '--fs-card-border': '1px solid rgba(0, 0, 0, 0.04)',
      '--fs-card-shadow': '0 2px 8px rgba(0, 0, 0, 0.03)',
      '--fs-brand': '#1677FF',
      '--fs-brand-soft': '#E6F4FF',
      '--fs-brand-ring': 'rgba(22, 119, 255, 0.15)',
      '--fs-error': '#FF4D4F',
      '--fs-error-soft': '#FFF2F0',
      '--fs-warning': '#FA8C16',
      '--fs-warning-soft': '#FFF7E6',
      '--fs-success': '#00B578',
      '--fs-success-soft': '#E8FFF3',
      '--fs-text': '#111827',
      '--fs-text-sub': '#4B5563',
      '--fs-text-muted': '#9CA3AF',
      '--fs-divider': '#F0F1F3',
      '--fs-input-bg': 'transparent',
      '--fs-input-border': 'transparent',
      '--fs-input-radius': '0px',
      '--fs-field-py': '14px',
    },
  },
}

export const MODERN_SKIN_LIST: ModernSkinDefinition[] = [
  MODERN_SKINS['fin-minimal'],
  MODERN_SKINS['clean-outline'],
  MODERN_SKINS['bank-card'],
]

function hexToRgba(hex: string, alpha: number): string {
  const m = hex.trim().match(/^#([0-9a-fA-F]{6})$/)
  if (!m) return `rgba(15, 82, 186, ${alpha})`
  const n = parseInt(m[1], 16)
  const r = (n >> 16) & 255
  const g = (n >> 8) & 255
  const b = n & 255
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

/** 合并皮肤基础令牌与商户级动态覆盖令牌（Theme Config JSON） */
export function resolveModernThemeVars(
  skin: ModernShellSkin,
  override?: ModernThemeOverride | null,
): Record<string, string> {
  const base = MODERN_SKINS[skin] || MODERN_SKINS['fin-minimal']
  const vars: Record<string, string> = { ...base.vars }
  if (!override) return vars
  if (override.brandColor && override.brandColor.trim()) {
    const color = override.brandColor.trim()
    vars['--fs-brand'] = color
    vars['--fs-brand-soft'] = override.brandSoft || hexToRgba(color, 0.09)
    vars['--fs-brand-ring'] = hexToRgba(color, 0.16)
  } else if (override.brandSoft) {
    vars['--fs-brand-soft'] = override.brandSoft
  }
  if (override.cardRadius) {
    vars['--fs-card-radius'] = override.cardRadius
  }
  if (override.density === 'compact') {
    vars['--fs-field-py'] = '9px'
  } else if (override.density === 'comfortable') {
    vars['--fs-field-py'] = '15px'
  }
  return vars
}

export function resolveShowTrustBar(
  skin: ModernShellSkin,
  override?: ModernThemeOverride | null,
): boolean {
  if (typeof override?.showTrustBar === 'boolean') return override.showTrustBar
  return Boolean((MODERN_SKINS[skin] || MODERN_SKINS['fin-minimal']).showTrustBar)
}

export function isFieldFilledValue(v: unknown): boolean {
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

export interface GroupProgressSummary {
  groupKey: string
  title: string
  total: number
  filled: number
  requiredTotal: number
  requiredFilled: number
  missingRequiredKeys: string[]
}

export interface FormProgressSummary {
  total: number
  filled: number
  percent: number
  requiredTotal: number
  requiredFilled: number
  missingRequiredKeys: string[]
  firstMissingRequiredKey: string | null
  groups: GroupProgressSummary[]
}

/** 计算长表单整体与各分组填写进度 + 未填必填项定位列表（兼容静态 required 与运行时动态 field.required） */
export function computeFormProgress(
  groups: Array<{ key: string; title?: string; items: Array<{ key: string; required?: boolean; rules?: Array<{ type?: string }> }> }>,
  fields: Record<string, { value?: unknown; visible?: boolean; required?: boolean } | undefined>,
): FormProgressSummary {
  let total = 0
  let filled = 0
  let requiredTotal = 0
  let requiredFilled = 0
  const missingRequiredKeys: string[] = []
  const groupSummaries: GroupProgressSummary[] = []

  for (const g of groups || []) {
    let gTotal = 0
    let gFilled = 0
    let gReqTotal = 0
    let gReqFilled = 0
    const gMissing: string[] = []

    for (const item of g.items || []) {
      const f = fields?.[item.key]
      if (f && f.visible === false) continue
      gTotal += 1
      total += 1
      const ok = isFieldFilledValue(f?.value)
      if (ok) {
        gFilled += 1
        filled += 1
      }
      const isReq =
        typeof f?.required === 'boolean'
          ? f.required
          : item.required === true ||
            (Array.isArray(item.rules) && item.rules.some((r) => r?.type === 'required'))
      if (isReq) {
        gReqTotal += 1
        requiredTotal += 1
        if (ok) {
          gReqFilled += 1
          requiredFilled += 1
        } else {
          gMissing.push(item.key)
          missingRequiredKeys.push(item.key)
        }
      }
    }

    groupSummaries.push({
      groupKey: g.key,
      title: g.title || g.key,
      total: gTotal,
      filled: gFilled,
      requiredTotal: gReqTotal,
      requiredFilled: gReqFilled,
      missingRequiredKeys: gMissing,
    })
  }

  const percent = total > 0 ? Math.round((filled / total) * 100) : 0
  return {
    total,
    filled,
    percent,
    requiredTotal,
    requiredFilled,
    missingRequiredKeys,
    firstMissingRequiredKey: missingRequiredKeys[0] || null,
    groups: groupSummaries,
  }
}

/** 金额/收入类数字预览（千分位 + 轻量万元换算，提升金融填报准确度） */
export function formatFintechNumberPreview(raw: unknown, label?: string): string {
  const str = String(raw ?? '').trim()
  if (!str || !/^-?\d+(\.\d+)?$/.test(str)) return ''
  const num = Number(str)
  if (!Number.isFinite(num) || num <= 0) return ''
  const lbl = String(label || '')
  const isAmountField = /金额|额度|收入|资产|负债|流水|租金|年薪|月薪|估值|房价|贷款|元/.test(lbl)
  if (!isAmountField) return ''
  const formatted = num.toLocaleString('zh-CN', { maximumFractionDigits: 2 })
  if (/万元/.test(lbl)) {
    return `约 ${formatted} 万元`
  }
  if (num >= 10000) {
    const wan = (num / 10000).toLocaleString('zh-CN', { maximumFractionDigits: 2 })
    return `千分位：${formatted}（约 ${wan} 万）`
  }
  return `千分位：${formatted}`
}
