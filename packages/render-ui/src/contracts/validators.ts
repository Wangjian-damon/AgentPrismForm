/**
 * 金融与通用表单算法级校验契约（零框架依赖）：
 * - GB 11643-1999 18位身份证 Mod-11 真实校验码 + 真实日历日期校验
 * - 银行卡 Luhn Mod-10 算法校验
 * - 中国大陆/国际手机号格式校验
 * - 数值区间（min/max/allowNegative）校验
 * - 日期区间（start <= end / minDate / maxDate / 长期有效）校验
 * - 文件上传体积（maxSizeMB）与扩展名/MIME 前端拦截校验
 */

export interface AlgorithmCheckResult {
  valid: boolean
  reason?: string
}

const IDCARD_WEIGHTS = [7, 9, 10, 5, 8, 4, 2, 1, 6, 3, 7, 9, 10, 5, 8, 4, 2]
const IDCARD_CHECK_CODES = ['1', '0', 'X', '9', '8', '7', '6', '5', '4', '3', '2']

/** GB 11643-1999 中国大陆 18 位身份证号真实日期 + Mod-11 校验位验证 */
export function validateCnIdcardChecksum(raw: string): AlgorithmCheckResult {
  const id = String(raw ?? '').trim().replace(/\s+/g, '').toUpperCase()
  if (!id) return { valid: true }
  if (!/^[1-9]\d{16}[\dX]$/.test(id)) {
    return { valid: false, reason: '请输入18位有效身份证号' }
  }
  const y = Number(id.slice(6, 10))
  const m = Number(id.slice(10, 12))
  const d = Number(id.slice(12, 14))
  if (y < 1900 || y > 2099 || m < 1 || m > 12 || d < 1 || d > 31) {
    return { valid: false, reason: '身份证出生日期不合法' }
  }
  const dt = new Date(y, m - 1, d)
  if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) {
    return { valid: false, reason: '身份证出生日期不存在' }
  }
  let sum = 0
  for (let i = 0; i < 17; i++) {
    sum += Number(id[i]) * IDCARD_WEIGHTS[i]
  }
  const expected = IDCARD_CHECK_CODES[sum % 11]
  if (id[17] !== expected) {
    return { valid: false, reason: '身份证校验位不正确，请核对末位数字或X' }
  }
  return { valid: true }
}

/** 国际标准 Luhn（Mod-10）银行卡号算法校验 */
export function validateBankCardLuhn(raw: string): AlgorithmCheckResult {
  const digits = String(raw ?? '').trim().replace(/\s+/g, '')
  if (!digits) return { valid: true }
  if (!/^\d{15,19}$/.test(digits)) {
    return { valid: false, reason: '请输入15至19位有效银行卡号' }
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
    return { valid: false, reason: '银行卡号校验未通过，请核对卡号是否输错' }
  }
  return { valid: true }
}

/** 中国大陆手机号 / 可选国际区号手机号校验 */
export function validateCnMobile(
  raw: string,
  opts?: { allowInternational?: boolean },
): AlgorithmCheckResult {
  const s = String(raw ?? '').trim().replace(/[\s-]/g, '')
  if (!s) return { valid: true }
  if (opts?.allowInternational && /^\+\d{7,15}$/.test(s)) {
    return { valid: true }
  }
  if (!/^1[3-9]\d{9}$/.test(s)) {
    return { valid: false, reason: '请输入11位有效中国大陆手机号' }
  }
  return { valid: true }
}

/** 数值范围与负数校验 */
export function validateNumericRange(
  raw: unknown,
  opts?: { min?: number; max?: number; allowNegative?: boolean },
): AlgorithmCheckResult {
  const s = String(raw ?? '').trim()
  if (!s) return { valid: true }
  const n = Number(s)
  if (!Number.isFinite(n)) return { valid: false, reason: '请输入有效数值' }
  if (opts?.allowNegative === false && n < 0) {
    return { valid: false, reason: '数值不能为负数' }
  }
  if (typeof opts?.min === 'number' && n < opts.min) {
    return { valid: false, reason: `数值不能小于 ${opts.min}` }
  }
  if (typeof opts?.max === 'number' && n > opts.max) {
    return { valid: false, reason: `数值不能大于 ${opts.max}` }
  }
  return { valid: true }
}

/** 日期区间校验（支持起止比较、minDate/maxDate 及“长期有效”标识） */
export function validateDateRangeValue(
  raw: unknown,
  opts?: { minDate?: string; maxDate?: string; allowLongTerm?: boolean },
): AlgorithmCheckResult {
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
    return { valid: false, reason: `开始日期不能早于 ${opts.minDate}` }
  }
  const isLongTerm = end === 'long_term' || end === '长期'
  if (isLongTerm && opts?.allowLongTerm === false) {
    return { valid: false, reason: '该日期区间不支持长期有效' }
  }
  if (end && !isLongTerm && opts?.maxDate && end > opts.maxDate) {
    return { valid: false, reason: `结束日期不能晚于 ${opts.maxDate}` }
  }
  if (start && end && !isLongTerm && start > end) {
    return { valid: false, reason: '结束日期不能早于开始日期' }
  }
  return { valid: true }
}

/** 前端上传文件体积与格式守卫（在调用 hostHandlers.uploadFile 之前拦截） */
export function validateUploadFile(
  file: { name?: string; size?: number; type?: string },
  opts?: { maxSizeMB?: number; accept?: string[] },
): AlgorithmCheckResult {
  const maxMB = typeof opts?.maxSizeMB === 'number' && opts.maxSizeMB > 0 ? opts.maxSizeMB : 10
  if (typeof file.size === 'number' && file.size > maxMB * 1024 * 1024) {
    return { valid: false, reason: `单个文件不能超过 ${maxMB}MB` }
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
      return { valid: false, reason: `仅支持以下格式：${allowed.join(' / ')}` }
    }
  }
  return { valid: true }
}

/** 根据字段定义自动执行算法级增强校验（供 Modern Render 实时提示，不破坏 FormCore 既有语义） */
export function runFieldAlgorithmCheck(
  item: { type?: string; key?: string; props?: Record<string, any> },
  value: unknown,
): AlgorithmCheckResult {
  if (value === undefined || value === null || value === '') return { valid: true }
  const t = String(item.type || '')
  const p = item.props || {}
  if (t === 'idcard' || p.validateAlgorithm === 'cn-idcard') {
    return validateCnIdcardChecksum(String(value))
  }
  if (t === 'bankCard' || p.validateAlgorithm === 'luhn') {
    return validateBankCardLuhn(String(value))
  }
  if (t === 'phone' || p.validateAlgorithm === 'cn-mobile') {
    return validateCnMobile(String(value), { allowInternational: Boolean(p.allowInternational) })
  }
  if (t === 'number' || t === 'stepper') {
    return validateNumericRange(value, {
      min: typeof p.min === 'number' ? p.min : undefined,
      max: typeof p.max === 'number' ? p.max : undefined,
      allowNegative: p.allowNegative,
    })
  }
  if (t === 'dateRange') {
    return validateDateRangeValue(value, {
      minDate: p.minDate,
      maxDate: p.maxDate,
      allowLongTerm: p.allowLongTerm,
    })
  }
  return { valid: true }
}
