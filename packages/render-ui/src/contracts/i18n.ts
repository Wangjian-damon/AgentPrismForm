/**
 * 零依赖 Modern UI 国际化契约（zh-CN / en-US）：
 * 默认语言为 zh-CN，100% 向后兼容既有渲染与测试；传入 en-US 后全控件、算法校验、
 * 软键盘、签名板、日期选择与审阅态文案均自动切换为地道英文。
 */

export type ModernLocale = 'zh-CN' | 'en-US'

export function normalizeModernLocale(raw?: string | null): ModernLocale {
  const s = String(raw || '').trim().toLowerCase()
  if (s === 'en' || s.startsWith('en-') || s.startsWith('en_')) return 'en-US'
  return 'zh-CN'
}

export interface ModernUiMessages {
  // Common actions
  cancel: string
  confirm: string
  close: string
  clear: string
  delete: string
  done: string
  searchPlaceholder: string
  inputPlaceholder: string
  selectPlaceholder: string
  selectAddressPlaceholder: string
  selectRegionTitle: string
  searchInputPlaceholder: string
  verifyCodePlaceholder: string
  verifyCodeLabel: string
  verifyCodeButton: string
  loadingOptions: string
  noOptions: string
  loadingRegion: string
  regionLoadFailed: string
  searching: string
  // Group & trust bar
  defaultGroupTitle: string
  trustBarText: string
  groupErrorBadge: (count: number) => string
  // Keyboard
  systemKeyboard: string
  switchToSoftKeyboard: string
  switchToSoftKeyboardTitle: string
  keyboardTapHint: string
  keyboardTitleIdcard: string
  keyboardBadgeIdcard: string
  keyboardTitleDigit: string
  keyboardBadgeDigit: string
  keyboardTitleNumber: string
  keyboardBadgeNumber: string
  keyboardTitleDefault: string
  keyboardHintWithSystem: (title: string) => string
  // Signature
  signatureTitle: string
  signatureConfirm: string
  signatureHint: string
  signatureWatermark: string
  signatureClear: string
  signatureReadyTip: string
  signatureEmptyTip: string
  signatureDoneName: string
  signatureAltPreview: string
  signatureAltSigned: string
  // Task & Agreement
  taskGoDefault: string
  taskGoSignature: string
  taskGoMap: string
  taskCompleted: string
  agreementDetailTitle: string
  agreementDefaultText: string
  agreementChecked: string
  agreementUnchecked: string
  // Date & DateRange
  dateStart: string
  dateEnd: string
  dateTo: string
  dateLongTerm: string
  dateLongTermValue: string
  dateRangeBounds: (min: string, max: string) => string
  dateUnlimited: string
  dateYearHead: string
  dateMonthHead: string
  dateDayHead: string
  dateYearOption: (y: number) => string
  dateMonthOption: (m: number) => string
  dateDayOption: (d: number) => string
  datePlaceholderDay: string
  datePlaceholderMonth: string
  datePlaceholderYear: string
  // Upload
  uploadImageAlt: string
  uploadAddText: string
  uploadLightboxAlt: string
  uploadFileAdd: (maxMB: number) => string
  uploadGuardFallback: string
  // Switch / Choices / Map
  switchOn: string
  switchOff: string
  mapPicker: string
  minSelectError: (min: number) => string
  maxSelectError: (max: number) => string
  // List
  listEmpty: string
  listItemTitle: (index1: number) => string
  listAddDefault: string
  listMinError: (min: number, label: string) => string
  listSubRequired: (label: string) => string
  listSubRegex: (label: string) => string
  listSubDuplicate: (label: string, firstIdx1: number) => string
  // Review Mode
  reviewEmpty: string
  reviewNotUploaded: string
  reviewNoItems: string
  reviewReveal: string
  reviewHide: string
  fallbackControl: (type: string) => string
  // Validators
  valIdcardFormat: string
  valIdcardBirthInvalid: string
  valIdcardBirthNonexistent: string
  valIdcardChecksum: string
  valBankCardLength: string
  valBankCardLuhn: string
  valMobileInvalid: string
  valMobileRequiredBeforeCode: string
  valNumberInvalid: string
  valNumberNegative: string
  valNumberMin: (min: number) => string
  valNumberMax: (max: number) => string
  valDateBeforeMin: (min: string) => string
  valDateNoLongTerm: string
  valDateAfterMax: (max: string) => string
  valDateEndBeforeStart: string
  valFileSizeExceeded: (maxMB: number) => string
  valFileTypeNotAllowed: (allowed: string) => string
}

const ZH_MESSAGES: ModernUiMessages = {
  cancel: '取消',
  confirm: '确认',
  close: '关闭',
  clear: '清空',
  delete: '删除',
  done: '完成',
  searchPlaceholder: '输入关键词快速筛选…',
  inputPlaceholder: '请输入',
  selectPlaceholder: '请选择',
  selectAddressPlaceholder: '请选择省市区',
  selectRegionTitle: '请选择地区',
  searchInputPlaceholder: '请输入关键词搜索',
  verifyCodePlaceholder: '请输入验证码',
  verifyCodeLabel: '短信验证码',
  verifyCodeButton: '获取验证码',
  loadingOptions: '加载选项中…',
  noOptions: '暂无可选项',
  loadingRegion: '加载下级地区中…',
  regionLoadFailed: '加载下级地区失败，可点击重试',
  searching: '联想检索中…',
  defaultGroupTitle: '表单分组',
  trustBarText: '信息采用银行级加密传输，仅用于本次业务审核',
  groupErrorBadge: (n) => `${n} 项待完善`,
  systemKeyboard: '系统键盘',
  switchToSoftKeyboard: '切软键盘',
  switchToSoftKeyboardTitle: '切换回内置安全软键盘',
  keyboardTapHint: '点击下方按键输入',
  keyboardTitleIdcard: '身份证安全数字键盘',
  keyboardBadgeIdcard: '身份证键盘 · X',
  keyboardTitleDigit: '金额 / 小数数字键盘',
  keyboardBadgeDigit: '小数键盘 · .',
  keyboardTitleNumber: '纯数字安全键盘',
  keyboardBadgeNumber: '纯数字键盘',
  keyboardTitleDefault: '标准键盘',
  keyboardHintWithSystem: (title) => `${title}（点击可切系统键盘）`,
  signatureTitle: '电子手写签名',
  signatureConfirm: '确认签署',
  signatureHint: '请在下方签名区内使用手指或鼠标正楷签署本人姓名',
  signatureWatermark: '签名区',
  signatureClear: '重写签名',
  signatureReadyTip: '已书写，点击右上角「确认签署」回写表单',
  signatureEmptyTip: '请先书写签名',
  signatureDoneName: '已手写电子签名',
  signatureAltPreview: '电子签名预览',
  signatureAltSigned: '已签署签名',
  taskGoDefault: '去办理',
  taskGoSignature: '去签名',
  taskGoMap: '去选点',
  taskCompleted: '已完成',
  agreementDetailTitle: '协议详情',
  agreementDefaultText: '请阅读并同意相关协议',
  agreementChecked: '已阅读并同意',
  agreementUnchecked: '未勾选',
  dateStart: '开始日期',
  dateEnd: '结束日期',
  dateTo: '至',
  dateLongTerm: '长期',
  dateLongTermValue: '长期',
  dateRangeBounds: (min, max) => `可选范围：${min} ～ ${max}`,
  dateUnlimited: '不限',
  dateYearHead: '年',
  dateMonthHead: '月',
  dateDayHead: '日',
  dateYearOption: (y) => `${y}年`,
  dateMonthOption: (m) => `${m}月`,
  dateDayOption: (d) => `${d}日`,
  datePlaceholderDay: '请选择日期',
  datePlaceholderMonth: '请选择年月',
  datePlaceholderYear: '请选择年份',
  uploadImageAlt: '已上传',
  uploadAddText: '上传资料',
  uploadLightboxAlt: '图片预览',
  uploadFileAdd: (maxMB) => `+ 选择附件（单文件 ≤ ${maxMB}MB）`,
  uploadGuardFallback: '文件不符合上传要求',
  switchOn: '已开启',
  switchOff: '未开启',
  mapPicker: '地图选点',
  minSelectError: (min) => `至少需选择 ${min} 项`,
  maxSelectError: (max) => `最多只能选择 ${max} 项`,
  listEmpty: '暂无条目，点击下方按钮添加',
  listItemTitle: (i) => `第 ${i} 项`,
  listAddDefault: '+ 添加一条',
  listMinError: (min, label) => `请至少填写 ${min} 条${label || '记录'}`,
  listSubRequired: (label) => `请完善${label}`,
  listSubRegex: (label) => `${label}格式有误`,
  listSubDuplicate: (label, firstIdx1) => `${label}不能与第 ${firstIdx1} 项重复`,
  reviewEmpty: '未填写',
  reviewNotUploaded: '未上传',
  reviewNoItems: '暂无条目',
  reviewReveal: '查看原文',
  reviewHide: '隐藏脱敏',
  fallbackControl: (t) => `扩展控件 (${t})`,
  valIdcardFormat: '请输入18位有效身份证号',
  valIdcardBirthInvalid: '身份证出生日期不合法',
  valIdcardBirthNonexistent: '身份证出生日期不存在',
  valIdcardChecksum: '身份证校验位不正确，请核对末位数字或X',
  valBankCardLength: '请输入15至19位有效银行卡号',
  valBankCardLuhn: '银行卡号校验未通过，请核对卡号是否输错',
  valMobileInvalid: '请输入11位有效中国大陆手机号',
  valMobileRequiredBeforeCode: '请先填写有效的手机号再获取验证码',
  valNumberInvalid: '请输入有效数值',
  valNumberNegative: '数值不能为负数',
  valNumberMin: (min) => `数值不能小于 ${min}`,
  valNumberMax: (max) => `数值不能大于 ${max}`,
  valDateBeforeMin: (min) => `开始日期不能早于 ${min}`,
  valDateNoLongTerm: '该日期区间不支持长期有效',
  valDateAfterMax: (max) => `结束日期不能晚于 ${max}`,
  valDateEndBeforeStart: '结束日期不能早于开始日期',
  valFileSizeExceeded: (maxMB) => `单个文件不能超过 ${maxMB}MB`,
  valFileTypeNotAllowed: (allowed) => `仅支持以下格式：${allowed}`,
}

const EN_MESSAGES: ModernUiMessages = {
  cancel: 'Cancel',
  confirm: 'Confirm',
  close: 'Close',
  clear: 'Clear',
  delete: 'Remove',
  done: 'Done',
  searchPlaceholder: 'Filter options…',
  inputPlaceholder: 'Enter value',
  selectPlaceholder: 'Select',
  selectAddressPlaceholder: 'Select region',
  selectRegionTitle: 'Select Region',
  searchInputPlaceholder: 'Type keyword to search',
  verifyCodePlaceholder: 'Enter code',
  verifyCodeLabel: 'Verification Code',
  verifyCodeButton: 'Send Code',
  loadingOptions: 'Loading options…',
  noOptions: 'No options available',
  loadingRegion: 'Loading sub-regions…',
  regionLoadFailed: 'Failed to load regions. Tap to retry.',
  searching: 'Searching…',
  defaultGroupTitle: 'Section',
  trustBarText: 'Encrypted end-to-end for verification only',
  groupErrorBadge: (n) => `${n} issue${n > 1 ? 's' : ''}`,
  systemKeyboard: 'System KB',
  switchToSoftKeyboard: 'Keypad',
  switchToSoftKeyboardTitle: 'Switch to built-in secure keypad',
  keyboardTapHint: 'Tap keys below to enter',
  keyboardTitleIdcard: 'Secure ID Keypad',
  keyboardBadgeIdcard: 'ID Keypad · X',
  keyboardTitleDigit: 'Decimal Keypad',
  keyboardBadgeDigit: 'Decimal · .',
  keyboardTitleNumber: 'Secure Numeric Keypad',
  keyboardBadgeNumber: 'Numeric Keypad',
  keyboardTitleDefault: 'Standard Keyboard',
  keyboardHintWithSystem: (title) => `${title} (tap for system keyboard)`,
  signatureTitle: 'Electronic Signature',
  signatureConfirm: 'Sign & Save',
  signatureHint: 'Sign your full name in the box below using finger or mouse',
  signatureWatermark: 'Sign Here',
  signatureClear: 'Clear',
  signatureReadyTip: 'Signed — tap "Sign & Save" to apply',
  signatureEmptyTip: 'Please draw your signature first',
  signatureDoneName: 'Signed Electronically',
  signatureAltPreview: 'Signature preview',
  signatureAltSigned: 'Signed signature',
  taskGoDefault: 'Start',
  taskGoSignature: 'Sign',
  taskGoMap: 'Pick Location',
  taskCompleted: 'Completed',
  agreementDetailTitle: 'Agreement Details',
  agreementDefaultText: 'Please read and accept the agreement',
  agreementChecked: 'Accepted',
  agreementUnchecked: 'Not accepted',
  dateStart: 'Start Date',
  dateEnd: 'End Date',
  dateTo: 'to',
  dateLongTerm: 'Long-term',
  dateLongTermValue: 'long_term',
  dateRangeBounds: (min, max) => `Range: ${min} – ${max}`,
  dateUnlimited: 'Any',
  dateYearHead: 'Year',
  dateMonthHead: 'Month',
  dateDayHead: 'Day',
  dateYearOption: (y) => `${y}`,
  dateMonthOption: (m) => String(m).padStart(2, '0'),
  dateDayOption: (d) => String(d).padStart(2, '0'),
  datePlaceholderDay: 'Select date',
  datePlaceholderMonth: 'Select month',
  datePlaceholderYear: 'Select year',
  uploadImageAlt: 'Uploaded',
  uploadAddText: 'Upload',
  uploadLightboxAlt: 'Image preview',
  uploadFileAdd: (maxMB) => `+ Attach File (≤ ${maxMB}MB each)`,
  uploadGuardFallback: 'File does not meet upload requirements',
  switchOn: 'On',
  switchOff: 'Off',
  mapPicker: 'Map Pin',
  minSelectError: (min) => `Select at least ${min} option${min > 1 ? 's' : ''}`,
  maxSelectError: (max) => `Select at most ${max} option${max > 1 ? 's' : ''}`,
  listEmpty: 'No items yet. Tap the button below to add one.',
  listItemTitle: (i) => `Item #${i}`,
  listAddDefault: '+ Add Item',
  listMinError: (min, label) => `Please add at least ${min} ${label || 'entry'}`,
  listSubRequired: (label) => `Please complete ${label}`,
  listSubRegex: (label) => `Invalid format for ${label}`,
  listSubDuplicate: (label, firstIdx1) => `${label} duplicates item #${firstIdx1}`,
  reviewEmpty: 'Not provided',
  reviewNotUploaded: 'Not uploaded',
  reviewNoItems: 'No items',
  reviewReveal: 'Show',
  reviewHide: 'Mask',
  fallbackControl: (t) => `Custom Control (${t})`,
  valIdcardFormat: 'Please enter a valid 18-digit ID number',
  valIdcardBirthInvalid: 'Invalid birth date in ID number',
  valIdcardBirthNonexistent: 'Non-existent calendar date in ID number',
  valIdcardChecksum: 'ID checksum mismatch — please check the last character',
  valBankCardLength: 'Please enter a valid 15–19 digit card number',
  valBankCardLuhn: 'Card number failed Luhn check — please verify digits',
  valMobileInvalid: 'Please enter a valid phone number',
  valMobileRequiredBeforeCode: 'Please enter a valid phone number before requesting a code',
  valNumberInvalid: 'Please enter a valid number',
  valNumberNegative: 'Value cannot be negative',
  valNumberMin: (min) => `Value must be at least ${min}`,
  valNumberMax: (max) => `Value must be at most ${max}`,
  valDateBeforeMin: (min) => `Start date cannot be earlier than ${min}`,
  valDateNoLongTerm: 'Long-term option is not allowed for this field',
  valDateAfterMax: (max) => `End date cannot be later than ${max}`,
  valDateEndBeforeStart: 'End date cannot be earlier than start date',
  valFileSizeExceeded: (maxMB) => `Each file must be under ${maxMB}MB`,
  valFileTypeNotAllowed: (allowed) => `Allowed formats: ${allowed}`,
}

export function getModernMessages(locale?: ModernLocale | string | null): ModernUiMessages {
  return normalizeModernLocale(locale) === 'en-US' ? EN_MESSAGES : ZH_MESSAGES
}
