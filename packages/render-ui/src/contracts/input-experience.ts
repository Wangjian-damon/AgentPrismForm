/**
 * 金融表单输入体验契约（零框架依赖，供 Vue / React / 小程序共用）：
 * - 分层键盘类型识别（idcard / digit / number / text）
 * - 输入态实时防呆清洗（不污染 FormCore 原始值）
 * - 展示态视觉分段格式化（手机号 3-4-4 / 银行卡 4-4-4-4 / 身份证 6-8-4）
 * - 只读审阅态（Review Mode）敏感信息脱敏与显隐判定
 */

import { getModernMessages, type ModernLocale } from './i18n'

export type ModernKeyboardKind = 'idcard' | 'digit' | 'number' | 'text'

/**
 * 软键盘启用策略：
 * - auto（生产 H5 推荐）：仅 idcard 使用自研 X 键九宫格，number/digit/phone 走原生 inputmode（保留短信验证码自动填充）
 * - always-custom（桌面展示站体验模式）：idcard / digit / number 均弹出内置金融软键盘，便于桌面直观体验
 * - native-only：全走原生键盘 + 实时字符防呆过滤
 */
export type ModernKeyboardPolicy = 'auto' | 'always-custom' | 'native-only'

export interface InputLikeItem {
  key?: string
  type?: string
  label?: string
  props?: {
    keyboardType?: string
    maxlength?: number
    decimalPlaces?: number
    [k: string]: unknown
  }
}

export function resolveModernKeyboardKind(item: InputLikeItem | undefined | null): ModernKeyboardKind {
  if (!item) return 'text'
  const t = String(item.type || '').toLowerCase()
  const kb = String(item.props?.keyboardType || '').toLowerCase()
  const key = String(item.key || '').toLowerCase()

  if (t === 'idcard' || kb === 'idcard') return 'idcard'
  if (kb === 'digit' || t === 'number') return 'digit'
  if (t === 'phone' || t === 'bankcard' || t === 'verifycode' || kb === 'number') return 'number'
  if (/id_?card|cert_?no/.test(key) && t === 'input') return 'idcard'
  return 'text'
}

export function shouldUseCustomKeyboard(
  kind: ModernKeyboardKind,
  policy: ModernKeyboardPolicy = 'auto',
): boolean {
  if (kind === 'text') return false
  if (policy === 'native-only') return false
  if (policy === 'always-custom') return true
  // auto：移动 H5 原生缺失身份证 X 键，因此仅 idcard 启用自研软键盘
  return kind === 'idcard'
}

export function getKeyboardMeta(
  kind: ModernKeyboardKind,
  locale?: ModernLocale,
): {
  title: string
  badge: string
  extraKey: string
} {
  const m = getModernMessages(locale)
  switch (kind) {
    case 'idcard':
      return { title: m.keyboardTitleIdcard, badge: m.keyboardBadgeIdcard, extraKey: 'X' }
    case 'digit':
      return { title: m.keyboardTitleDigit, badge: m.keyboardBadgeDigit, extraKey: '.' }
    case 'number':
      return { title: m.keyboardTitleNumber, badge: m.keyboardBadgeNumber, extraKey: '' }
    default:
      return { title: m.keyboardTitleDefault, badge: '', extraKey: '' }
  }
}

/**
 * 输入态字符防呆清洗：确保回写到 FormCore 的始终是纯净合法原值。
 */
export function sanitizeByKeyboardKind(
  raw: string,
  kind: ModernKeyboardKind,
  opts?: { maxlength?: number; decimalPlaces?: number },
): string {
  const s = String(raw ?? '')
  const maxLen = typeof opts?.maxlength === 'number' && opts.maxlength > 0 ? opts.maxlength : undefined

  if (kind === 'idcard') {
    const cleaned = s.replace(/[^0-9xX]/g, '').toUpperCase()
    let out = ''
    for (let i = 0; i < cleaned.length; i++) {
      const ch = cleaned[i]
      if (ch === 'X') {
        // 身份证校验位 X 只允许出现在第 18 位（索引 17）
        if (out.length === 17) out += 'X'
      } else {
        out += ch
      }
      if (out.length >= (maxLen ?? 18)) break
    }
    return out
  }

  if (kind === 'number') {
    const digits = s.replace(/\D/g, '')
    return maxLen ? digits.slice(0, maxLen) : digits
  }

  if (kind === 'digit') {
    const decLimit = typeof opts?.decimalPlaces === 'number' ? opts.decimalPlaces : 2
    let cleaned = s.replace(/[^0-9.]/g, '')
    if (cleaned.startsWith('.')) cleaned = `0${cleaned}`
    const firstDot = cleaned.indexOf('.')
    if (firstDot >= 0) {
      const intPart = cleaned.slice(0, firstDot)
      const fracPart = cleaned
        .slice(firstDot + 1)
        .replace(/\./g, '')
        .slice(0, Math.max(0, decLimit))
      cleaned = `${intPart}.${fracPart}`
    }
    return maxLen ? cleaned.slice(0, maxLen) : cleaned
  }

  return maxLen ? s.slice(0, maxLen) : s
}

/** 展示态视觉分段（仅用于 UI 呈现，绝不写入 FormCore） */
export function formatInputDisplayValue(
  raw: string,
  item: InputLikeItem | undefined | null,
): string {
  const s = String(raw ?? '').trim()
  if (!s || !item) return s
  const t = String(item.type || '').toLowerCase()
  const key = String(item.key || '').toLowerCase()

  if (t === 'phone' || (/phone|mobile/.test(key) && /^1\d{3,10}$/.test(s))) {
    const digits = s.replace(/\D/g, '').slice(0, 11)
    if (digits.length <= 3) return digits
    if (digits.length <= 7) return `${digits.slice(0, 3)} ${digits.slice(3)}`
    return `${digits.slice(0, 3)} ${digits.slice(3, 7)} ${digits.slice(7)}`
  }

  if (t === 'bankcard' || /bank_?card/.test(key)) {
    const digits = s.replace(/\D/g, '')
    return digits.replace(/(.{4})(?=.)/g, '$1 ')
  }

  if (t === 'idcard' || /id_?card|cert_?no/.test(key)) {
    const clean = s.replace(/\s+/g, '').toUpperCase()
    if (clean.length <= 6) return clean
    if (clean.length <= 14) return `${clean.slice(0, 6)} ${clean.slice(6)}`
    return `${clean.slice(0, 6)} ${clean.slice(6, 14)} ${clean.slice(14)}`
  }

  return s
}

export function stripDisplayFormatting(formatted: string, kind: ModernKeyboardKind): string {
  if (kind === 'text') return formatted
  return String(formatted ?? '').replace(/\s+/g, '')
}

/** 判断字段是否属于金融敏感信息（只读审阅态自动提供脱敏保护） */
export function isSensitiveField(item: InputLikeItem | undefined | null): boolean {
  if (!item) return false
  const t = String(item.type || '').toLowerCase()
  const key = String(item.key || '').toLowerCase()
  const label = String(item.label || '')
  if (t === 'phone' || t === 'idcard' || t === 'bankcard') return true
  if (/phone|mobile|id_?card|cert_?no|bank_?card/.test(key)) return true
  if (/手机号|联系电话|身份证|证件号|银行卡/.test(label)) return true
  return false
}

/** 敏感字段脱敏展示（用于只读审阅态 Review Mode） */
export function maskSensitiveValue(
  raw: string,
  item: InputLikeItem | undefined | null,
): string {
  const s = String(raw ?? '').trim().replace(/\s+/g, '')
  if (!s || !item) return s
  const t = String(item.type || '').toLowerCase()
  const key = String(item.key || '').toLowerCase()
  const label = String(item.label || '')

  if (t === 'phone' || /phone|mobile/.test(key) || /手机|电话/.test(label)) {
    if (s.length >= 7) return `${s.slice(0, 3)}****${s.slice(-4)}`
    return s
  }

  if (t === 'idcard' || /id_?card|cert_?no/.test(key) || /身份证|证件号/.test(label)) {
    if (s.length >= 10) return `${s.slice(0, 4)}${'*'.repeat(Math.max(4, s.length - 8))}${s.slice(-4)}`
    return s
  }

  if (t === 'bankcard' || /bank_?card/.test(key) || /银行卡/.test(label)) {
    if (s.length >= 8) return `${s.slice(0, 4)} **** **** ${s.slice(-4)}`
    return s
  }

  return s
}
