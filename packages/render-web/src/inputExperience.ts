/**
 * React Web / WebView 输入体验、只读审阅脱敏与转化埋点契约（零外部依赖）。
 * 与 form-render-ui/src/contracts/{input-experience,telemetry}.ts 保持完全一致的行为语义。
 */

import { getWebMessages, type WebLocale } from './i18nMessages'

export type WebKeyboardKind = 'idcard' | 'digit' | 'number' | 'text'

export type WebTelemetryEventType =
  | 'field_focus'
  | 'field_blur'
  | 'field_change'
  | 'field_error'
  | 'step_change'

export interface WebTelemetryEvent {
  type: WebTelemetryEventType
  timestamp: number
  fieldKey?: string
  fieldType?: string
  durationMs?: number
  errorMessage?: string
  stepIndex?: number
  stepCount?: number
}

export type WebTelemetryHandler = (event: WebTelemetryEvent) => void

export interface WebInputLikeItem {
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

export function resolveWebKeyboardKind(item: WebInputLikeItem | undefined | null): WebKeyboardKind {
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

export function sanitizeWebInput(
  raw: string,
  kind: WebKeyboardKind,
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

/** 展示态视觉分段（仅 UI 展示，绝不污染提交给 FormCore 的原始值） */
export function formatWebInputDisplay(
  raw: string,
  item: WebInputLikeItem | undefined | null,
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

export function stripWebDisplayFormatting(formatted: string, kind: WebKeyboardKind): string {
  if (kind === 'text') return formatted
  return String(formatted ?? '').replace(/\s+/g, '')
}

export function isWebSensitiveField(item: WebInputLikeItem | undefined | null): boolean {
  if (!item) return false
  const t = String(item.type || '').toLowerCase()
  const key = String(item.key || '').toLowerCase()
  const label = String(item.label || '')
  if (t === 'phone' || t === 'idcard' || t === 'bankcard') return true
  if (/phone|mobile|id_?card|cert_?no|bank_?card/.test(key)) return true
  if (/手机号|联系电话|身份证|证件号|银行卡/.test(label)) return true
  return false
}

export function maskWebSensitiveValue(
  raw: string,
  item: WebInputLikeItem | undefined | null,
): string {
  const s = String(raw ?? '').trim().replace(/\s+/g, '')
  if (!s || !item) return s
  const t = String(item.type || '').toLowerCase()
  const key = String(item.key || '').toLowerCase()
  const label = String(item.label || '')

  if (t === 'phone' || /phone|mobile/.test(key) || /手机|电话/.test(label)) {
    return s.length >= 7 ? `${s.slice(0, 3)}****${s.slice(-4)}` : s
  }
  if (t === 'idcard' || /id_?card|cert_?no/.test(key) || /身份证|证件号/.test(label)) {
    return s.length >= 10
      ? `${s.slice(0, 4)}${'*'.repeat(Math.max(4, s.length - 8))}${s.slice(-4)}`
      : s
  }
  if (t === 'bankcard' || /bank_?card/.test(key) || /银行卡/.test(label)) {
    return s.length >= 8 ? `${s.slice(0, 4)} **** **** ${s.slice(-4)}` : s
  }
  return s
}

export function formatWebReviewValue(
  item: WebInputLikeItem & { initOptions?: Array<{ code: unknown; name: string }> },
  field?: { value?: unknown; showValue?: string },
  locale?: WebLocale,
): string {
  const msg = getWebMessages(locale)
  if (field?.showValue) return String(field.showValue)
  const v = field?.value
  if (v === undefined || v === null || v === '') return ''
  if (item.type === 'agreement') {
    return v === true || v === '1' || v === 1 ? msg.agreementChecked : msg.agreementUnchecked
  }
  if (item.type === 'switch') {
    const on = v === true || v === '1' || v === 1 || v === item.props?.trueValue
    return on ? String(item.props?.activeText || msg.switchOn) : String(item.props?.inactiveText || msg.switchOff)
  }
  if (item.type === 'rate') {
    const max = typeof item.props?.max === 'number' ? item.props.max : 5
    return msg.rateScore(v, max)
  }
  if (item.type === 'stepper') {
    const unit = item.props?.unit ? String(item.props.unit) : ''
    return `${v}${unit}`
  }
  if (item.type === 'dateRange') {
    if (Array.isArray(v)) {
      const s = v[0] || ''
      const e = v[1] === 'long_term' ? msg.dateLongTerm : v[1] || ''
      return s || e ? `${s || msg.dateUnselected} ${msg.dateTo} ${e || msg.dateUnselected}` : ''
    }
    if (typeof v === 'object') {
      const obj = v as Record<string, any>
      const s = obj.start || ''
      const e = obj.end === 'long_term' ? msg.dateLongTerm : obj.end || ''
      return s || e ? `${s || msg.dateUnselected} ${msg.dateTo} ${e || msg.dateUnselected}` : ''
    }
  }
  if (Array.isArray(v)) {
    if (!v.length) return ''
    if (item.type === 'list') return msg.listCount(v.length)
    if (item.type === 'imageUpload') return msg.imageUploadedCount(v.length)
    if (item.type === 'fileUpload') return msg.fileUploadedCount(v.length)
    if (item.type === 'checkboxGroup' && Array.isArray(item.initOptions)) {
      return v
        .map((code) => item.initOptions?.find((o) => String(o.code) === String(code))?.name || String(code))
        .join(locale === 'en-US' ? ', ' : '、')
    }
    return v
      .map((x: any) => (x && typeof x === 'object' ? x.name || x.label || x.code : x))
      .filter(Boolean)
      .join(' / ')
  }
  if (typeof v === 'object') {
    const obj = v as Record<string, any>
    return String(obj.name ?? obj.label ?? obj.code ?? '')
  }
  if ((item.type === 'select' || item.type === 'radioGroup') && Array.isArray(item.initOptions)) {
    const hit = item.initOptions.find((o) => String(o.code) === String(v))
    if (hit) return hit.name
  }
  const formatted = formatWebInputDisplay(String(v), item)
  const suffix = item.props?.suffix || item.props?.unit
  return suffix ? `${formatted} ${suffix}` : formatted
}

export interface WebAlgorithmCheckResult {
  valid: boolean
  reason?: string
}

const IDCARD_WEIGHTS = [7, 9, 10, 5, 8, 4, 2, 1, 6, 3, 7, 9, 10, 5, 8, 4, 2]
const IDCARD_CHECK_CODES = ['1', '0', 'X', '9', '8', '7', '6', '5', '4', '3', '2']

/** GB 11643-1999 18位身份证真实日历日期 + Mod-11 校验位校验 */
export function validateWebCnIdcardChecksum(
  raw: string,
  locale?: WebLocale,
): WebAlgorithmCheckResult {
  const msg = getWebMessages(locale)
  const id = String(raw ?? '').trim().replace(/\s+/g, '').toUpperCase()
  if (!id) return { valid: true }
  if (!/^[1-9]\d{16}[\dX]$/.test(id)) {
    return { valid: false, reason: msg.valIdcardFormat }
  }
  const y = Number(id.slice(6, 10))
  const m = Number(id.slice(10, 12))
  const d = Number(id.slice(12, 14))
  if (y < 1900 || y > 2099 || m < 1 || m > 12 || d < 1 || d > 31) {
    return { valid: false, reason: msg.valIdcardBirthInvalid }
  }
  const dt = new Date(y, m - 1, d)
  if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) {
    return { valid: false, reason: msg.valIdcardBirthNonexistent }
  }
  let sum = 0
  for (let i = 0; i < 17; i++) {
    sum += Number(id[i]) * IDCARD_WEIGHTS[i]
  }
  if (id[17] !== IDCARD_CHECK_CODES[sum % 11]) {
    return { valid: false, reason: msg.valIdcardChecksum }
  }
  return { valid: true }
}

/** 银行卡号 Luhn（Mod-10）校验 */
export function validateWebBankCardLuhn(
  raw: string,
  locale?: WebLocale,
): WebAlgorithmCheckResult {
  const msg = getWebMessages(locale)
  const digits = String(raw ?? '').trim().replace(/\s+/g, '')
  if (!digits) return { valid: true }
  if (!/^\d{15,19}$/.test(digits)) {
    return { valid: false, reason: msg.valBankCardLength }
  }
  let sum = 0
  let shouldDouble = false
  for (let i = digits.length - 1; i >= 0; i--) {
    let n = Number(digits[i])
    if (shouldDouble) {
      n *= 2
      if (n > 9) n -= 9
    }
    sum += n
    shouldDouble = !shouldDouble
  }
  if (sum % 10 !== 0) {
    return { valid: false, reason: msg.valBankCardLuhn }
  }
  return { valid: true }
}

/** 中国大陆手机号 / 可选国际区号校验 */
export function validateWebCnMobile(
  raw: string,
  opts?: { allowInternational?: boolean; locale?: WebLocale },
): WebAlgorithmCheckResult {
  const msg = getWebMessages(opts?.locale)
  const s = String(raw ?? '').trim().replace(/[\s-]/g, '')
  if (!s) return { valid: true }
  if (opts?.allowInternational && /^\+\d{7,15}$/.test(s)) {
    return { valid: true }
  }
  if (!/^1[3-9]\d{9}$/.test(s)) {
    return { valid: false, reason: msg.valMobileInvalid }
  }
  return { valid: true }
}

export function validateWebNumericRange(
  raw: unknown,
  opts?: { min?: number; max?: number; allowNegative?: boolean; locale?: WebLocale },
): WebAlgorithmCheckResult {
  const msg = getWebMessages(opts?.locale)
  const s = String(raw ?? '').trim()
  if (!s) return { valid: true }
  const n = Number(s)
  if (!Number.isFinite(n)) return { valid: false, reason: msg.valNumberInvalid }
  if (opts?.allowNegative === false && n < 0) return { valid: false, reason: msg.valNumberNegative }
  if (typeof opts?.min === 'number' && n < opts.min) {
    return { valid: false, reason: msg.valNumberMin(opts.min) }
  }
  if (typeof opts?.max === 'number' && n > opts.max) {
    return { valid: false, reason: msg.valNumberMax(opts.max) }
  }
  return { valid: true }
}

export function validateWebDateRangeValue(
  raw: unknown,
  opts?: { minDate?: string; maxDate?: string; allowLongTerm?: boolean; locale?: WebLocale },
): WebAlgorithmCheckResult {
  const msg = getWebMessages(opts?.locale)
  if (!raw) return { valid: true }
  let start = ''
  let end = ''
  if (Array.isArray(raw)) {
    start = String(raw[0] || '').trim()
    end = String(raw[1] || '').trim()
  } else if (typeof raw === 'object') {
    const obj = raw as Record<string, unknown>
    start = String(obj.start || '').trim()
    end = String(obj.end || '').trim()
  }
  if (!start && !end) return { valid: true }
  if (start && opts?.minDate && start < opts.minDate) {
    return { valid: false, reason: msg.valDateBeforeMin(opts.minDate) }
  }
  const isLongTerm = end === 'long_term' || end === '长期'
  if (isLongTerm && opts?.allowLongTerm === false) {
    return { valid: false, reason: msg.valDateNoLongTerm }
  }
  if (end && !isLongTerm && opts?.maxDate && end > opts.maxDate) {
    return { valid: false, reason: msg.valDateAfterMax(opts.maxDate) }
  }
  if (start && end && !isLongTerm && start > end) {
    return { valid: false, reason: msg.valDateEndBeforeStart }
  }
  return { valid: true }
}

export function validateWebUploadFile(
  file: { name?: string; size?: number; type?: string },
  opts?: { maxSizeMB?: number; accept?: string[]; locale?: WebLocale },
): WebAlgorithmCheckResult {
  const msg = getWebMessages(opts?.locale)
  const maxMB = typeof opts?.maxSizeMB === 'number' && opts.maxSizeMB > 0 ? opts.maxSizeMB : 10
  if (typeof file.size === 'number' && file.size > maxMB * 1024 * 1024) {
    return { valid: false, reason: msg.valFileSizeExceeded(maxMB) }
  }
  if (Array.isArray(opts?.accept) && opts.accept.length > 0 && file.name) {
    const lower = file.name.toLowerCase()
    const allowed = opts.accept.map((ext) => ext.toLowerCase().trim()).filter(Boolean)
    const matched = allowed.some((rule) => {
      if (rule.startsWith('.')) return lower.endsWith(rule)
      if (rule.endsWith('/*') && file.type) return file.type.toLowerCase().startsWith(rule.slice(0, -1))
      return lower.endsWith(`.${rule}`)
    })
    if (!matched) {
      return { valid: false, reason: msg.valFileTypeNotAllowed(allowed.join(' / ')) }
    }
  }
  return { valid: true }
}

export function runWebAlgorithmCheck(
  item: WebInputLikeItem | undefined | null,
  value: unknown,
  locale?: WebLocale,
): WebAlgorithmCheckResult {
  if (!item || value === undefined || value === null || value === '') return { valid: true }
  const t = String(item.type || '')
  const p = (item.props || {}) as Record<string, any>
  if (t === 'idcard' || p.validateAlgorithm === 'cn-idcard') {
    return validateWebCnIdcardChecksum(String(value), locale)
  }
  if (t === 'bankCard' || p.validateAlgorithm === 'luhn') {
    return validateWebBankCardLuhn(String(value), locale)
  }
  if (t === 'phone' || p.validateAlgorithm === 'cn-mobile') {
    return validateWebCnMobile(String(value), { allowInternational: Boolean(p.allowInternational), locale })
  }
  if (t === 'number' || t === 'stepper') {
    return validateWebNumericRange(value, {
      min: typeof p.min === 'number' ? p.min : undefined,
      max: typeof p.max === 'number' ? p.max : undefined,
      allowNegative: p.allowNegative,
      locale,
    })
  }
  if (t === 'dateRange') {
    return validateWebDateRangeValue(value, {
      minDate: p.minDate,
      maxDate: p.maxDate,
      allowLongTerm: p.allowLongTerm,
      locale,
    })
  }
  return { valid: true }
}
