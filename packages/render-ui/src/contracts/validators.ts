/**
 * 金融与通用表单算法级校验契约（零框架依赖）：
 * - GB 11643-1999 18位身份证 Mod-11 真实校验码 + 真实日历日期校验
 * - 银行卡 Luhn Mod-10 算法校验
 * - 中国大陆/国际手机号格式校验
 * - 数值区间（min/max/allowNegative）校验
 * - 日期区间（start <= end / minDate / maxDate / 长期有效）校验
 * - 文件上传体积（maxSizeMB）与扩展名/MIME 前端拦截校验
 */

import { getModernMessages, type ModernLocale } from './i18n'

export interface AlgorithmCheckResult {
  valid: boolean
  reason?: string
}

const IDCARD_WEIGHTS = [7, 9, 10, 5, 8, 4, 2, 1, 6, 3, 7, 9, 10, 5, 8, 4, 2]
const IDCARD_CHECK_CODES = ['1', '0', 'X', '9', '8', '7', '6', '5', '4', '3', '2']

/** GB 11643-1999 中国大陆 18 位身份证号真实日期 + Mod-11 校验位验证 */
export function validateCnIdcardChecksum(
  raw: string,
  opts?: { locale?: ModernLocale },
): AlgorithmCheckResult {
  const m = getModernMessages(opts?.locale)
  const id = String(raw ?? '').trim().replace(/\s+/g, '').toUpperCase()
  if (!id) return { valid: true }
  if (!/^[1-9]\d{16}[\dX]$/.test(id)) {
    return { valid: false, reason: m.valIdcardFormat }
  }
  const y = Number(id.slice(6, 10))
  const mon = Number(id.slice(10, 12))
  const d = Number(id.slice(12, 14))
  if (y < 1900 || y > 2099 || mon < 1 || mon > 12 || d < 1 || d > 31) {
    return { valid: false, reason: m.valIdcardBirthInvalid }
  }
  const dt = new Date(y, mon - 1, d)
  if (dt.getFullYear() !== y || dt.getMonth() !== mon - 1 || dt.getDate() !== d) {
    return { valid: false, reason: m.valIdcardBirthNonexistent }
  }
  let sum = 0
  for (let i = 0; i < 17; i++) {
    sum += Number(id[i]) * IDCARD_WEIGHTS[i]
  }
  const expected = IDCARD_CHECK_CODES[sum % 11]
  if (id[17] !== expected) {
    return { valid: false, reason: m.valIdcardChecksum }
  }
  return { valid: true }
}

/** 国际标准 Luhn（Mod-10）银行卡号算法校验 */
export function validateBankCardLuhn(
  raw: string,
  opts?: { locale?: ModernLocale },
): AlgorithmCheckResult {
  const m = getModernMessages(opts?.locale)
  const digits = String(raw ?? '').trim().replace(/\s+/g, '')
  if (!digits) return { valid: true }
  if (!/^\d{15,19}$/.test(digits)) {
    return { valid: false, reason: m.valBankCardLength }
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
    return { valid: false, reason: m.valBankCardLuhn }
  }
  return { valid: true }
}

/** 中国大陆手机号 / 可选国际区号手机号校验 */
export function validateCnMobile(
  raw: string,
  opts?: { allowInternational?: boolean; locale?: ModernLocale },
): AlgorithmCheckResult {
  const m = getModernMessages(opts?.locale)
  const s = String(raw ?? '').trim().replace(/[\s-]/g, '')
  if (!s) return { valid: true }
  if (opts?.allowInternational && /^\+\d{7,15}$/.test(s)) {
    return { valid: true }
  }
  if (!/^1[3-9]\d{9}$/.test(s)) {
    return { valid: false, reason: m.valMobileInvalid }
  }
  return { valid: true }
}

/** 数值范围与负数校验 */
export function validateNumericRange(
  raw: unknown,
  opts?: { min?: number; max?: number; allowNegative?: boolean; locale?: ModernLocale },
): AlgorithmCheckResult {
  const m = getModernMessages(opts?.locale)
  const s = String(raw ?? '').trim()
  if (!s) return { valid: true }
  const n = Number(s)
  if (!Number.isFinite(n)) return { valid: false, reason: m.valNumberInvalid }
  if (opts?.allowNegative === false && n < 0) {
    return { valid: false, reason: m.valNumberNegative }
  }
  if (typeof opts?.min === 'number' && n < opts.min) {
    return { valid: false, reason: m.valNumberMin(opts.min) }
  }
  if (typeof opts?.max === 'number' && n > opts.max) {
    return { valid: false, reason: m.valNumberMax(opts.max) }
  }
  return { valid: true }
}

/** 日期区间校验（支持起止比较、minDate/maxDate 及“长期有效”标识） */
export function validateDateRangeValue(
  raw: unknown,
  opts?: { minDate?: string; maxDate?: string; allowLongTerm?: boolean; locale?: ModernLocale },
): AlgorithmCheckResult {
  const m = getModernMessages(opts?.locale)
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
    return { valid: false, reason: m.valDateBeforeMin(opts.minDate) }
  }
  const isLongTerm = end === 'long_term' || end === '长期' || end === 'Long-term'
  if (isLongTerm && opts?.allowLongTerm === false) {
    return { valid: false, reason: m.valDateNoLongTerm }
  }
  if (end && !isLongTerm && opts?.maxDate && end > opts.maxDate) {
    return { valid: false, reason: m.valDateAfterMax(opts.maxDate) }
  }
  if (start && end && !isLongTerm && start > end) {
    return { valid: false, reason: m.valDateEndBeforeStart }
  }
  return { valid: true }
}

/** 前端上传文件体积与格式守卫（在调用 hostHandlers.uploadFile 之前拦截） */
export function validateUploadFile(
  file: { name?: string; size?: number; type?: string },
  opts?: { maxSizeMB?: number; accept?: string[]; locale?: ModernLocale },
): AlgorithmCheckResult {
  const m = getModernMessages(opts?.locale)
  const maxMB = typeof opts?.maxSizeMB === 'number' && opts.maxSizeMB > 0 ? opts.maxSizeMB : 10
  if (typeof file.size === 'number' && file.size > maxMB * 1024 * 1024) {
    return { valid: false, reason: m.valFileSizeExceeded(maxMB) }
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
      return { valid: false, reason: m.valFileTypeNotAllowed(allowed.join(' / ')) }
    }
  }
  return { valid: true }
}

/** 根据字段定义自动执行算法级增强校验（供 Modern Render 实时提示，不破坏 FormCore 既有语义） */
export function runFieldAlgorithmCheck(
  item: { type?: string; key?: string; props?: Record<string, any> },
  value: unknown,
  locale?: ModernLocale,
): AlgorithmCheckResult {
  if (value === undefined || value === null || value === '') return { valid: true }
  const t = String(item.type || '')
  const p = item.props || {}
  if (t === 'idcard' || p.validateAlgorithm === 'cn-idcard') {
    return validateCnIdcardChecksum(String(value), { locale })
  }
  if (t === 'bankCard' || p.validateAlgorithm === 'luhn') {
    return validateBankCardLuhn(String(value), { locale })
  }
  if (t === 'phone' || p.validateAlgorithm === 'cn-mobile') {
    return validateCnMobile(String(value), { allowInternational: Boolean(p.allowInternational), locale })
  }
  if (t === 'number' || t === 'stepper') {
    return validateNumericRange(value, {
      min: typeof p.min === 'number' ? p.min : undefined,
      max: typeof p.max === 'number' ? p.max : undefined,
      allowNegative: p.allowNegative,
      locale,
    })
  }
  if (t === 'dateRange') {
    return validateDateRangeValue(value, {
      minDate: p.minDate,
      maxDate: p.maxDate,
      allowLongTerm: p.allowLongTerm,
      locale,
    })
  }
  return { valid: true }
}
