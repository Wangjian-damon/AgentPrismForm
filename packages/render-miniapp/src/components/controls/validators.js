/**
 * 微信小程序端算法级校验契约（零外部依赖，与 Vue Modern & React Web 语义 100% 一致）
 */
var IDCARD_WEIGHTS = [7, 9, 10, 5, 8, 4, 2, 1, 6, 3, 7, 9, 10, 5, 8, 4, 2]
var IDCARD_CHECK_CODES = ['1', '0', 'X', '9', '8', '7', '6', '5', '4', '3', '2']

function validateCnIdcardChecksum(raw) {
  var id = String(raw == null ? '' : raw).trim().replace(/\s+/g, '').toUpperCase()
  if (!id) return { valid: true }
  if (!/^[1-9]\d{16}[\dX]$/.test(id)) {
    return { valid: false, reason: '请输入18位有效身份证号' }
  }
  var y = Number(id.slice(6, 10))
  var m = Number(id.slice(10, 12))
  var d = Number(id.slice(12, 14))
  if (y < 1900 || y > 2099 || m < 1 || m > 12 || d < 1 || d > 31) {
    return { valid: false, reason: '身份证出生日期不合法' }
  }
  var dt = new Date(y, m - 1, d)
  if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) {
    return { valid: false, reason: '身份证出生日期不存在' }
  }
  var sum = 0
  for (var i = 0; i < 17; i += 1) {
    sum += Number(id[i]) * IDCARD_WEIGHTS[i]
  }
  if (id[17] !== IDCARD_CHECK_CODES[sum % 11]) {
    return { valid: false, reason: '身份证校验位不正确，请核对末位数字或X' }
  }
  return { valid: true }
}

function validateBankCardLuhn(raw) {
  var digits = String(raw == null ? '' : raw).trim().replace(/\s+/g, '')
  if (!digits) return { valid: true }
  if (!/^\d{15,19}$/.test(digits)) {
    return { valid: false, reason: '请输入15至19位有效银行卡号' }
  }
  var sum = 0
  var shouldDouble = false
  for (var i = digits.length - 1; i >= 0; i -= 1) {
    var n = Number(digits[i])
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

function validateCnMobile(raw, opts) {
  var s = String(raw == null ? '' : raw).trim().replace(/[\s-]/g, '')
  if (!s) return { valid: true }
  if (opts && opts.allowInternational && /^\+\d{7,15}$/.test(s)) {
    return { valid: true }
  }
  if (!/^1[3-9]\d{9}$/.test(s)) {
    return { valid: false, reason: '请输入11位有效中国大陆手机号' }
  }
  return { valid: true }
}

function validateNumericRange(raw, opts) {
  var s = String(raw == null ? '' : raw).trim()
  if (!s) return { valid: true }
  var n = Number(s)
  if (!isFinite(n)) return { valid: false, reason: '请输入有效数值' }
  if (opts && opts.allowNegative === false && n < 0) {
    return { valid: false, reason: '数值不能为负数' }
  }
  if (opts && typeof opts.min === 'number' && n < opts.min) {
    return { valid: false, reason: '数值不能小于 ' + opts.min }
  }
  if (opts && typeof opts.max === 'number' && n > opts.max) {
    return { valid: false, reason: '数值不能大于 ' + opts.max }
  }
  return { valid: true }
}

function validateDateRangeValue(raw, opts) {
  if (!raw) return { valid: true }
  var start = ''
  var end = ''
  if (Array.isArray(raw)) {
    start = String(raw[0] || '').trim()
    end = String(raw[1] || '').trim()
  } else if (typeof raw === 'object') {
    start = String(raw.start || '').trim()
    end = String(raw.end || '').trim()
  }
  if (!start && !end) return { valid: true }
  if (start && opts && opts.minDate && start < opts.minDate) {
    return { valid: false, reason: '开始日期不能早于 ' + opts.minDate }
  }
  var isLongTerm = end === 'long_term' || end === '长期'
  if (isLongTerm && opts && opts.allowLongTerm === false) {
    return { valid: false, reason: '该日期区间不支持长期有效' }
  }
  if (end && !isLongTerm && opts && opts.maxDate && end > opts.maxDate) {
    return { valid: false, reason: '结束日期不能晚于 ' + opts.maxDate }
  }
  if (start && end && !isLongTerm && start > end) {
    return { valid: false, reason: '结束日期不能早于开始日期' }
  }
  return { valid: true }
}

function validateUploadFile(file, opts) {
  var maxMB = opts && typeof opts.maxSizeMB === 'number' && opts.maxSizeMB > 0 ? opts.maxSizeMB : 10
  if (file && typeof file.size === 'number' && file.size > maxMB * 1024 * 1024) {
    return { valid: false, reason: '单个文件不能超过 ' + maxMB + 'MB' }
  }
  if (opts && Array.isArray(opts.accept) && opts.accept.length > 0 && file && file.name) {
    var lower = String(file.name).toLowerCase()
    var allowed = opts.accept
      .map(function (ext) { return String(ext || '').toLowerCase().trim() })
      .filter(Boolean)
    var matched = allowed.some(function (rule) {
      if (rule.indexOf('.') === 0) return lower.slice(-rule.length) === rule
      if (rule.slice(-2) === '/*' && file.type) {
        return String(file.type).toLowerCase().indexOf(rule.slice(0, -1)) === 0
      }
      var dotRule = '.' + rule
      return lower.slice(-dotRule.length) === dotRule
    })
    if (!matched) {
      return { valid: false, reason: '仅支持以下格式：' + allowed.join(' / ') }
    }
  }
  return { valid: true }
}

function runFieldAlgorithmCheck(item, value) {
  if (!item || value === undefined || value === null || value === '') return { valid: true }
  var raw = item.raw || item
  var t = String(raw.type || item.type || '')
  var p = raw.props || {}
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

module.exports = {
  validateCnIdcardChecksum: validateCnIdcardChecksum,
  validateBankCardLuhn: validateBankCardLuhn,
  validateCnMobile: validateCnMobile,
  validateNumericRange: validateNumericRange,
  validateDateRangeValue: validateDateRangeValue,
  validateUploadFile: validateUploadFile,
  runFieldAlgorithmCheck: runFieldAlgorithmCheck,
}
