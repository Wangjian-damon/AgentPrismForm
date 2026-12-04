/**
 * 作用域化皮肤令牌系统（Scoped Theme Token System · 零 DOM / 零 node:* 依赖）：
 * - 直接兼容 form-agent 的 ThemeConfigJson（skin / override.brandColor / override.cardRadius / override.density / submitText）；
 * - 所有令牌仅作用于当前挂载宿主 `.apf-cip-host` 的局部 CSS 变量，允许同一页面同时挂载多套不同皮肤（如银行深蓝 + 极简对话 + 暗黑极客）且零样式污染。
 */

export type IntakeSkinId =
  | 'warm-paper'
  | 'bank-navy'
  | 'clean-outline'
  | 'tdesign'
  | 'fin-minimal'
  | 'dark-obsidian'

export type IntakeDensity = 'comfortable' | 'compact'

export interface IntakeThemeTokens {
  bg: string
  surface: string
  surfaceSoft: string
  paper: string
  ink: string
  ink2: string
  muted: string
  muted2: string
  line: string
  lineStrong: string
  primary: string
  primaryInk: string
  accent: string
  accentSoft: string
  greenInk: string
  greenBg: string
  greenLine: string
  seal: string
  radiusLg: string
  radiusMd: string
  radiusSm: string
  fontSans: string
  fontSerif: string
}

export interface IntakeThemeConfig {
  skin?: IntakeSkinId
  density?: IntakeDensity
  /** 主按钮 / 选中态 / 进度条品牌主色（快捷覆写） */
  primaryColor?: string
  /** 品牌主色上的前景色（默认自动按亮度匹配白/深色，亦可手动指定） */
  primaryInkColor?: string
  /** 辅助强调色（推演高亮 / 链接） */
  accentColor?: string
  /** 画布背景色 */
  bgColor?: string
  /** 卡片表面色 */
  surfaceColor?: string
  /** 言笺纸面底色 */
  paperColor?: string
  /** 印章落款色 */
  sealColor?: string
  /** 大卡片圆角，如 '16px' 或 16 */
  cardRadius?: string | number
  /** 正文字体族 */
  fontSans?: string
  /** 言笺衬线字体族 */
  fontSerif?: string
  /** 任意精细令牌覆盖 */
  tokens?: Partial<IntakeThemeTokens>
  /** 任意额外自定义 CSS 变量，如 { '--my-brand': '#0052d9' } */
  customCssVars?: Record<string, string>
}

/** 兼容 form-agent 生成的 ThemeConfigJson 结构 */
export interface ThemeConfigJsonLike {
  version?: string
  skin?: string
  override?: {
    brandColor?: string
    cardRadius?: string | number
    density?: string
    showTrustBar?: boolean
  }
  formMode?: string
  showProgressBar?: boolean
  submitText?: string
  density?: string
}

export interface ResolvedIntakeTheme {
  skin: IntakeSkinId
  isDark: boolean
  density: IntakeDensity
  tokens: IntakeThemeTokens
  cssVars: Record<string, string>
  submitTextOverride?: string
}

const DEFAULT_SANS = '-apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif'
const DEFAULT_SERIF = '"Songti SC", "Noto Serif SC", "Source Han Serif SC", Georgia, serif'

export const BUILT_IN_SKIN_PRESETS: Record<
  IntakeSkinId,
  { id: IntakeSkinId; name: string; description: string; isDark: boolean; tokens: IntakeThemeTokens }
> = {
  'warm-paper': {
    id: 'warm-paper',
    name: '暖纸言笺',
    description: '默认克制暖纸与墨色质感，适合通用场景与长表核对',
    isDark: false,
    tokens: {
      bg: '#f7f6f2',
      surface: '#ffffff',
      surfaceSoft: '#faf9f6',
      paper: '#fcfaf4',
      ink: '#181613',
      ink2: '#3f3b36',
      muted: '#78716c',
      muted2: '#a8a29e',
      line: '#e6e1d6',
      lineStrong: '#d4cdc0',
      primary: '#181613',
      primaryInk: '#faf6ee',
      accent: '#2347a6',
      accentSoft: '#f0f4ff',
      greenInk: '#0d6e52',
      greenBg: '#eefaf4',
      greenLine: '#b7e4cc',
      seal: '#b91c1c',
      radiusLg: '18px',
      radiusMd: '12px',
      radiusSm: '8px',
      fontSans: DEFAULT_SANS,
      fontSerif: DEFAULT_SERIF,
    },
  },
  'bank-navy': {
    id: 'bank-navy',
    name: '银行深蓝',
    description: '金融授信与政务高频风格，沉稳深海蓝主色配清爽灰白底',
    isDark: false,
    tokens: {
      bg: '#f2f5fa',
      surface: '#ffffff',
      surfaceSoft: '#f6f8fc',
      paper: '#fbfcfe',
      ink: '#0f1f38',
      ink2: '#334866',
      muted: '#64748b',
      muted2: '#94a3b8',
      line: '#dde5f0',
      lineStrong: '#c5d2e4',
      primary: '#163b72',
      primaryInk: '#ffffff',
      accent: '#1d5bbf',
      accentSoft: '#edf4ff',
      greenInk: '#0a7a5a',
      greenBg: '#ebfaf4',
      greenLine: '#aee3cd',
      seal: '#c02626',
      radiusLg: '16px',
      radiusMd: '10px',
      radiusSm: '6px',
      fontSans: DEFAULT_SANS,
      fontSerif: DEFAULT_SERIF,
    },
  },
  'clean-outline': {
    id: 'clean-outline',
    name: '极简纯白',
    description: '高通透线框与极简黑白，适合嵌入 AI 对话流与现代 SaaS',
    isDark: false,
    tokens: {
      bg: '#fafafa',
      surface: '#ffffff',
      surfaceSoft: '#f6f6f7',
      paper: '#ffffff',
      ink: '#111827',
      ink2: '#374151',
      muted: '#6b7280',
      muted2: '#9ca3af',
      line: '#e5e7eb',
      lineStrong: '#d1d5db',
      primary: '#111827',
      primaryInk: '#ffffff',
      accent: '#2563eb',
      accentSoft: '#eff6ff',
      greenInk: '#059669',
      greenBg: '#ecfdf5',
      greenLine: '#a7f3d0',
      seal: '#b91c1c',
      radiusLg: '14px',
      radiusMd: '10px',
      radiusSm: '6px',
      fontSans: DEFAULT_SANS,
      fontSerif: DEFAULT_SANS,
    },
  },
  tdesign: {
    id: 'tdesign',
    name: 'TDesign 蓝',
    description: '对齐企微/微信生态与 TDesign 视觉语言，腾讯蓝高亮与标准圆角',
    isDark: false,
    tokens: {
      bg: '#f3f4f7',
      surface: '#ffffff',
      surfaceSoft: '#f7f8fa',
      paper: '#ffffff',
      ink: '#1f2329',
      ink2: '#4e5969',
      muted: '#86909c',
      muted2: '#a9aeb8',
      line: '#e5e6eb',
      lineStrong: '#c9cdd4',
      primary: '#0052d9',
      primaryInk: '#ffffff',
      accent: '#0052d9',
      accentSoft: '#f2f6ff',
      greenInk: '#00a870',
      greenBg: '#e8f8f2',
      greenLine: '#a9e2cc',
      seal: '#d54941',
      radiusLg: '12px',
      radiusMd: '9px',
      radiusSm: '6px',
      fontSans: DEFAULT_SANS,
      fontSerif: DEFAULT_SANS,
    },
  },
  'fin-minimal': {
    id: 'fin-minimal',
    name: '金融极简',
    description: '兼容 form-agent 默认 fin-minimal 皮肤，干净克制',
    isDark: false,
    tokens: {
      bg: '#f6f7f9',
      surface: '#ffffff',
      surfaceSoft: '#f9fafb',
      paper: '#fcfcfd',
      ink: '#161b26',
      ink2: '#344054',
      muted: '#667085',
      muted2: '#98a2b3',
      line: '#e4e7ec',
      lineStrong: '#d0d5dd',
      primary: '#1d4ed8',
      primaryInk: '#ffffff',
      accent: '#1d4ed8',
      accentSoft: '#eff6ff',
      greenInk: '#067647',
      greenBg: '#ecfdf3',
      greenLine: '#abefc6',
      seal: '#b42318',
      radiusLg: '16px',
      radiusMd: '10px',
      radiusSm: '8px',
      fontSans: DEFAULT_SANS,
      fontSerif: DEFAULT_SERIF,
    },
  },
  'dark-obsidian': {
    id: 'dark-obsidian',
    name: '暗夜黑曜',
    description: '深色模式与开发者/极客工具原生融合，低眩光高对比',
    isDark: true,
    tokens: {
      bg: '#121316',
      surface: '#1b1d22',
      surfaceSoft: '#22252b',
      paper: '#191b20',
      ink: '#f3f4f6',
      ink2: '#d1d5db',
      muted: '#9ca3af',
      muted2: '#6b7280',
      line: '#2d3139',
      lineStrong: '#3f4552',
      primary: '#f3f4f6',
      primaryInk: '#121316',
      accent: '#60a5fa',
      accentSoft: 'rgba(96, 165, 250, 0.14)',
      greenInk: '#34d399',
      greenBg: 'rgba(16, 185, 129, 0.14)',
      greenLine: 'rgba(52, 211, 153, 0.34)',
      seal: '#f87171',
      radiusLg: '16px',
      radiusMd: '11px',
      radiusSm: '7px',
      fontSans: DEFAULT_SANS,
      fontSerif: DEFAULT_SERIF,
    },
  },
}

function normalizeCssLen(val?: string | number): string | undefined {
  if (val === undefined || val === null || val === '') return undefined
  if (typeof val === 'number' && Number.isFinite(val)) return `${val}px`
  return String(val).trim()
}

function mapExternalSkin(raw?: string): IntakeSkinId {
  if (!raw) return 'warm-paper'
  const s = String(raw).trim().toLowerCase()
  if (s === 'bank-card' || s === 'bank-navy') return 'bank-navy'
  if (s === 'clean-outline') return 'clean-outline'
  if (s === 'tdesign') return 'tdesign'
  if (s === 'fin-minimal') return 'fin-minimal'
  if (s === 'dark-obsidian' || s === 'dark') return 'dark-obsidian'
  return 'warm-paper'
}

/** 根据 HEX 颜色亮度自动推导高对比前景色 */
function autoContrastInk(hex: string): string {
  const m = hex.trim().match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i)
  if (!m) return '#ffffff'
  const raw = m[1].length === 3 ? m[1].split('').map((c) => c + c).join('') : m[1]
  const r = parseInt(raw.slice(0, 2), 16)
  const g = parseInt(raw.slice(2, 4), 16)
  const b = parseInt(raw.slice(4, 6), 16)
  const luma = 0.299 * r + 0.587 * g + 0.114 * b
  return luma > 175 ? '#181613' : '#ffffff'
}

export function resolveIntakeTheme(input?: IntakeThemeConfig | ThemeConfigJsonLike | null): ResolvedIntakeTheme {
  const cfg = (input || {}) as IntakeThemeConfig & ThemeConfigJsonLike
  const skin = mapExternalSkin(cfg.skin)
  const preset = BUILT_IN_SKIN_PRESETS[skin]
  const rawDensity = cfg.density || cfg.override?.density
  const density: IntakeDensity = rawDensity === 'compact' ? 'compact' : 'comfortable'

  const primaryColor = cfg.primaryColor || cfg.override?.brandColor || cfg.tokens?.primary || preset.tokens.primary
  const primaryInk =
    cfg.primaryInkColor ||
    cfg.tokens?.primaryInk ||
    (primaryColor !== preset.tokens.primary ? autoContrastInk(primaryColor) : preset.tokens.primaryInk)
  const radiusLg = normalizeCssLen(cfg.cardRadius ?? cfg.override?.cardRadius) || cfg.tokens?.radiusLg || preset.tokens.radiusLg

  const tokens: IntakeThemeTokens = {
    ...preset.tokens,
    ...(cfg.tokens || {}),
    ...(cfg.bgColor ? { bg: cfg.bgColor } : {}),
    ...(cfg.surfaceColor ? { surface: cfg.surfaceColor } : {}),
    ...(cfg.paperColor ? { paper: cfg.paperColor } : {}),
    ...(cfg.accentColor ? { accent: cfg.accentColor } : {}),
    ...(cfg.sealColor ? { seal: cfg.sealColor } : {}),
    ...(cfg.fontSans ? { fontSans: cfg.fontSans } : {}),
    ...(cfg.fontSerif ? { fontSerif: cfg.fontSerif } : {}),
    primary: primaryColor,
    primaryInk,
    radiusLg,
  }

  const cssVars: Record<string, string> = {
    '--bg': tokens.bg,
    '--surface': tokens.surface,
    '--surface-soft': tokens.surfaceSoft,
    '--paper': tokens.paper,
    '--ink': tokens.ink,
    '--ink-2': tokens.ink2,
    '--muted': tokens.muted,
    '--muted-2': tokens.muted2,
    '--line': tokens.line,
    '--line-strong': tokens.lineStrong,
    '--primary': tokens.primary,
    '--primary-ink': tokens.primaryInk,
    '--accent': tokens.accent,
    '--accent-soft': tokens.accentSoft,
    '--green-ink': tokens.greenInk,
    '--green-bg': tokens.greenBg,
    '--green-line': tokens.greenLine,
    '--green-border': tokens.greenLine,
    '--indigo-ink': tokens.accent,
    '--indigo-bg': tokens.accentSoft,
    '--seal': tokens.seal,
    '--radius-lg': tokens.radiusLg,
    '--radius-md': tokens.radiusMd,
    '--radius-sm': tokens.radiusSm,
    '--font-sans': tokens.fontSans,
    '--font-serif': tokens.fontSerif,
    '--card-pad': density === 'compact' ? '13px' : '18px',
    '--field-gap': density === 'compact' ? '10px' : '15px',
    '--input-h': density === 'compact' ? '38px' : '44px',
    ...(cfg.customCssVars || {}),
  }

  return {
    skin,
    isDark: preset.isDark,
    density,
    tokens,
    cssVars,
    submitTextOverride: typeof cfg.submitText === 'string' && cfg.submitText.trim() ? cfg.submitText.trim() : undefined,
  }
}

/** 生成用于内联 style 或 DOM 元素注入的 CSS 变量键值对 */
export function applyThemeVarsToElement(el: { style?: { setProperty: (k: string, v: string) => void } } | null, theme: ResolvedIntakeTheme): void {
  if (!el?.style) return
  for (const [k, v] of Object.entries(theme.cssVars)) {
    el.style.setProperty(k, v)
  }
}
