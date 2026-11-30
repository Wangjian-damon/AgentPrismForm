/**
 * 零依赖 React Web 国际化字典（zh-CN / en-US，纯 TS 无 React 依赖，便于无头单测）：
 * 默认语言为 zh-CN，100% 向后兼容；切换为 en-US 后全部表单容器、分组、24 控件、
 * 审阅脱敏态与算法校验提示自动切换为英文。
 */

export type WebLocale = 'zh-CN' | 'en-US'

export function normalizeWebLocale(raw?: string | null): WebLocale {
  const s = String(raw || '').trim().toLowerCase()
  if (s === 'en' || s.startsWith('en-') || s.startsWith('en_')) return 'en-US'
  return 'zh-CN'
}

export interface WebUiMessages {
  // FormRender / Progress / Steps
  progressLabel: (percent: number, reqFilled: number, reqTotal: number) => string
  jumpToNextRequired: string
  stepFallback: (idx1: number) => string
  prevStep: string
  nextStep: string
  submitDefault: string
  submitting: string
  // FormGroup
  trustBarText: string
  defaultGroupTitle: string
  groupErrorBadge: (count: number) => string
  emptyGroupText: string
  // Review Mode
  reviewEmpty: string
  reviewReveal: string
  reviewHide: string
  agreementChecked: string
  agreementUnchecked: string
  switchOn: string
  switchOff: string
  rateScore: (value: unknown, max: number) => string
  listCount: (count: number) => string
  imageUploadedCount: (count: number) => string
  fileUploadedCount: (count: number) => string
  // Common actions & pickers
  selectPlaceholder: string
  inputPlaceholder: (label?: string) => string
  selectPlaceholderWithLabel: (label?: string) => string
  searchPlaceholder: (label?: string) => string
  searching: string
  confirm: string
  cancel: string
  clear: string
  delete: string
  remove: string
  retry: string
  loading: string
  noOptions: string
  noData: string
  // Address & Cascader
  selectAddressPlaceholder: string
  selectAddressTitle: string
  mapPicker: string
  addressLoadFailed: string
  // Date & DateRange
  dateStart: string
  dateEnd: string
  dateTo: string
  dateLongTerm: string
  dateUnselected: string
  dateSelectTitle: (label?: string) => string
  dateLabelFallback: string
  datePlaceholderYear: string
  datePlaceholderMonth: string
  datePlaceholderDay: string
  dateYearAria: string
  dateMonthAria: string
  dateDayAria: string
  dateYearOption: (y: number) => string
  dateMonthOption: (m: number) => string
  dateDayOption: (d: number) => string
  // Verify Code
  verifyCodeButton: string
  verifyCodeSending: string
  verifyCodePlaceholder: string
  verifyMobileRequired: string
  verifyMobileInvalid: string
  verifySendFailed: string
  // Upload & Universal Controls
  uploadText: string
  uploadMissingUrl: string
  uploadFailed: string
  uploadImageInvalid: string
  uploadFileInvalid: string
  uploadFileFailed: string
  uploadDeleteAria: string
  uploadPreviewAria: string
  uploadPreviewAlt: string
  uploadFileFallbackName: string
  minSelectError: (min: number) => string
  maxSelectError: (max: number) => string
  decreaseAria: string
  increaseAria: string
  starAria: (star: number) => string
  sliderFallbackAria: string
  // List
  listAddDefault: string
  listNoSubItems: string
  // Agreement & Extension
  agreementDefaultTitle: string
  agreementViewTitle: string
  agreementDefaultContent: string
  agreementDefaultText: string
  extensionSignatureHint: string
  extensionTaskHint: string
  extensionCustomHint: string
  extensionDefaultHint: string
  extensionLaunchedNote: (label: string, taskType: string) => string
  // Algorithmic Validators
  valRequired: string
  valIdcardFormat: string
  valIdcardBirthInvalid: string
  valIdcardBirthNonexistent: string
  valIdcardChecksum: string
  valBankCardLength: string
  valBankCardLuhn: string
  valMobileInvalid: string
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

const ZH_MESSAGES: WebUiMessages = {
  progressLabel: (p, rf, rt) => `填写进度 ${p}%（必填 ${rf}/${rt}）`,
  jumpToNextRequired: '定位未填 ›',
  stepFallback: (n) => `第${n}步`,
  prevStep: '上一步',
  nextStep: '下一步',
  submitDefault: '提交表单',
  submitting: '提交中…',
  trustBarText: '信息采用银行级加密传输，仅用于本次业务审核',
  defaultGroupTitle: '表单分组',
  groupErrorBadge: (c) => `${c} 项待完善`,
  emptyGroupText: '该分组暂无字段',
  reviewEmpty: '未填写',
  reviewReveal: '查看原文',
  reviewHide: '隐藏脱敏',
  agreementChecked: '已阅读并同意',
  agreementUnchecked: '未勾选',
  switchOn: '已开启',
  switchOff: '已关闭',
  rateScore: (v, max) => `${v} / ${max} 分`,
  listCount: (n) => `共 ${n} 条记录`,
  imageUploadedCount: (n) => `已上传 ${n} 张`,
  fileUploadedCount: (n) => `已上传 ${n} 个附件`,
  selectPlaceholder: '请选择',
  inputPlaceholder: (label) => `请输入${label || ''}`,
  selectPlaceholderWithLabel: (label) => `请选择${label || ''}`,
  searchPlaceholder: (label) => `请输入关键词搜索${label || ''}`,
  searching: '搜索中…',
  confirm: '确定',
  cancel: '取消',
  clear: '清除',
  delete: '删除',
  remove: '移除',
  retry: '重试',
  loading: '加载中...',
  noOptions: '暂无选项',
  noData: '暂无数据',
  selectAddressPlaceholder: '请选择省市区',
  selectAddressTitle: '选择地址',
  mapPicker: '地图选点',
  addressLoadFailed: '地址加载失败。',
  dateStart: '开始日期',
  dateEnd: '结束日期',
  dateTo: '至',
  dateLongTerm: '长期',
  dateUnselected: '未选',
  dateSelectTitle: (label) => `选择${label || '日期'}`,
  dateLabelFallback: '日期',
  datePlaceholderYear: '请选择年份',
  datePlaceholderMonth: '请选择年月',
  datePlaceholderDay: '请选择日期',
  dateYearAria: '年份',
  dateMonthAria: '月份',
  dateDayAria: '日期',
  dateYearOption: (y) => `${y}年`,
  dateMonthOption: (m) => `${m}月`,
  dateDayOption: (d) => `${d}日`,
  verifyCodeButton: '获取验证码',
  verifyCodeSending: '发送中',
  verifyCodePlaceholder: '请输入验证码',
  verifyMobileRequired: '请先填写手机号再获取验证码',
  verifyMobileInvalid: '请先输入有效手机号',
  verifySendFailed: '发送失败',
  uploadText: '上传',
  uploadMissingUrl: '上传未返回 url',
  uploadFailed: '上传失败',
  uploadImageInvalid: '图片不符合上传要求',
  uploadFileInvalid: '文件不符合要求',
  uploadFileFailed: '附件上传失败',
  uploadDeleteAria: '删除图片',
  uploadPreviewAria: '图片大图预览',
  uploadPreviewAlt: '大图预览',
  uploadFileFallbackName: '附件',
  minSelectError: (min) => `至少选择 ${min} 项`,
  maxSelectError: (max) => `最多选择 ${max} 项`,
  decreaseAria: '减少',
  increaseAria: '增加',
  starAria: (s) => `${s}星`,
  sliderFallbackAria: '滑块',
  listAddDefault: '+ 添加',
  listNoSubItems: '子表单未定义字段',
  agreementDefaultTitle: '相关服务协议',
  agreementViewTitle: '查看协议',
  agreementDefaultContent: '请阅读并同意相关服务协议。',
  agreementDefaultText: '同意协议',
  extensionSignatureHint: '宿主扩展壳 · 手写签名',
  extensionTaskHint: '宿主扩展壳 · 外跳任务（form-render-task）',
  extensionCustomHint: '宿主插槽 · 由业务注册表渲染',
  extensionDefaultHint: '宿主扩展壳 · 暂不支持直接编辑',
  extensionLaunchedNote: (label, taskType) => `已触发外跳任务：${label}（${taskType}）`,
  valRequired: '字段不能为空',
  valIdcardFormat: '请输入18位有效身份证号',
  valIdcardBirthInvalid: '身份证出生日期格式异常',
  valIdcardBirthNonexistent: '身份证出生日期不存在，请核对',
  valIdcardChecksum: '身份证号校验位错误，请核对最后一位',
  valBankCardLength: '请输入12～19位有效银行卡号',
  valBankCardLuhn: '银行卡号校验不通过（Luhn），请核对卡号',
  valMobileInvalid: '请输入11位有效手机号',
  valNumberInvalid: '请输入有效数字',
  valNumberNegative: '数值不能小于 0',
  valNumberMin: (min) => `数值不能小于 ${min}`,
  valNumberMax: (max) => `数值不能大于 ${max}`,
  valDateBeforeMin: (min) => `日期不能早于 ${min}`,
  valDateNoLongTerm: '该日期字段不支持“长期”选项',
  valDateAfterMax: (max) => `日期不能晚于 ${max}`,
  valDateEndBeforeStart: '结束日期不能早于开始日期',
  valFileSizeExceeded: (maxMB) => `单个文件大小不能超过 ${maxMB}MB`,
  valFileTypeNotAllowed: (allowed) => `仅支持 ${allowed} 格式文件`,
}

const EN_MESSAGES: WebUiMessages = {
  progressLabel: (p, rf, rt) => `Progress ${p}% (Required ${rf}/${rt})`,
  jumpToNextRequired: 'Next required ›',
  stepFallback: (n) => `Step ${n}`,
  prevStep: 'Previous',
  nextStep: 'Next',
  submitDefault: 'Submit Form',
  submitting: 'Submitting…',
  trustBarText: 'Encrypted transmission · Used solely for this submission',
  defaultGroupTitle: 'Section',
  groupErrorBadge: (c) => (c === 1 ? '1 issue' : `${c} issues`),
  emptyGroupText: 'No fields in this section',
  reviewEmpty: 'Not provided',
  reviewReveal: 'Show',
  reviewHide: 'Mask',
  agreementChecked: 'Agreed',
  agreementUnchecked: 'Not checked',
  switchOn: 'Enabled',
  switchOff: 'Disabled',
  rateScore: (v, max) => `${v} / ${max}`,
  listCount: (n) => `${n} item${n === 1 ? '' : 's'}`,
  imageUploadedCount: (n) => `${n} image${n === 1 ? '' : 's'} uploaded`,
  fileUploadedCount: (n) => `${n} file${n === 1 ? '' : 's'} uploaded`,
  selectPlaceholder: 'Select',
  inputPlaceholder: (label) => (label && !/[\u4e00-\u9fff]/.test(label) ? `Enter ${label}` : 'Enter value'),
  selectPlaceholderWithLabel: (label) => (label && !/[\u4e00-\u9fff]/.test(label) ? `Select ${label}` : 'Select'),
  searchPlaceholder: (label) => (label && !/[\u4e00-\u9fff]/.test(label) ? `Search ${label}` : 'Search…'),
  searching: 'Searching…',
  confirm: 'Confirm',
  cancel: 'Cancel',
  clear: 'Clear',
  delete: 'Delete',
  remove: 'Remove',
  retry: 'Retry',
  loading: 'Loading…',
  noOptions: 'No options available',
  noData: 'No data',
  selectAddressPlaceholder: 'Select region',
  selectAddressTitle: 'Select Region',
  mapPicker: 'Pick on map',
  addressLoadFailed: 'Failed to load regions.',
  dateStart: 'Start date',
  dateEnd: 'End date',
  dateTo: 'to',
  dateLongTerm: 'Long-term',
  dateUnselected: 'Unset',
  dateSelectTitle: (label) => (label ? `Select ${label}` : 'Select Date'),
  dateLabelFallback: 'Date',
  datePlaceholderYear: 'Select year',
  datePlaceholderMonth: 'Select month',
  datePlaceholderDay: 'Select date',
  dateYearAria: 'Year',
  dateMonthAria: 'Month',
  dateDayAria: 'Day',
  dateYearOption: (y) => String(y),
  dateMonthOption: (m) => String(m).padStart(2, '0'),
  dateDayOption: (d) => String(d).padStart(2, '0'),
  verifyCodeButton: 'Send Code',
  verifyCodeSending: 'Sending…',
  verifyCodePlaceholder: 'Enter verification code',
  verifyMobileRequired: 'Please enter a mobile number first',
  verifyMobileInvalid: 'Please enter a valid mobile number first',
  verifySendFailed: 'Failed to send code',
  uploadText: 'Upload',
  uploadMissingUrl: 'Upload response missing url',
  uploadFailed: 'Upload failed',
  uploadImageInvalid: 'Image does not meet upload requirements',
  uploadFileInvalid: 'File does not meet upload requirements',
  uploadFileFailed: 'Attachment upload failed',
  uploadDeleteAria: 'Delete image',
  uploadPreviewAria: 'Image preview',
  uploadPreviewAlt: 'Preview',
  uploadFileFallbackName: 'Attachment',
  minSelectError: (min) => `Select at least ${min} option${min === 1 ? '' : 's'}`,
  maxSelectError: (max) => `Select at most ${max} option${max === 1 ? '' : 's'}`,
  decreaseAria: 'Decrease',
  increaseAria: 'Increase',
  starAria: (s) => `${s} star${s === 1 ? '' : 's'}`,
  sliderFallbackAria: 'Slider',
  listAddDefault: '+ Add',
  listNoSubItems: 'No sub-fields configured',
  agreementDefaultTitle: 'Terms & Agreement',
  agreementViewTitle: 'View Agreement',
  agreementDefaultContent: 'Please read and accept the service agreement.',
  agreementDefaultText: 'Accept agreement',
  extensionSignatureHint: 'Host extension · Signature',
  extensionTaskHint: 'Host extension · External task (form-render-task)',
  extensionCustomHint: 'Host slot · Rendered via customControls',
  extensionDefaultHint: 'Host extension · Direct editing unavailable',
  extensionLaunchedNote: (label, taskType) => `Launched task: ${label} (${taskType})`,
  valRequired: 'This field is required',
  valIdcardFormat: 'Please enter a valid 18-digit ID number',
  valIdcardBirthInvalid: 'Invalid birth date in ID number',
  valIdcardBirthNonexistent: 'Birth date in ID number does not exist',
  valIdcardChecksum: 'ID number checksum mismatch (Mod-11)',
  valBankCardLength: 'Please enter a 12–19 digit bank card number',
  valBankCardLuhn: 'Bank card number failed Luhn checksum',
  valMobileInvalid: 'Please enter a valid 11-digit mobile number',
  valNumberInvalid: 'Please enter a valid number',
  valNumberNegative: 'Value cannot be negative',
  valNumberMin: (min) => `Value cannot be less than ${min}`,
  valNumberMax: (max) => `Value cannot exceed ${max}`,
  valDateBeforeMin: (min) => `Date cannot be earlier than ${min}`,
  valDateNoLongTerm: 'Long-term is not allowed for this field',
  valDateAfterMax: (max) => `Date cannot be later than ${max}`,
  valDateEndBeforeStart: 'End date cannot be earlier than start date',
  valFileSizeExceeded: (maxMB) => `File size cannot exceed ${maxMB}MB`,
  valFileTypeNotAllowed: (allowed) => `Only ${allowed} files are supported`,
}

export function getWebMessages(locale?: WebLocale | string | null): WebUiMessages {
  return normalizeWebLocale(locale) === 'en-US' ? EN_MESSAGES : ZH_MESSAGES
}
