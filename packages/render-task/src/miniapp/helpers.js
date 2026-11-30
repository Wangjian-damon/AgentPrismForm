/**
 * form-render-task/miniapp — 小程序端 task 分类工具（纯 JS，可直接 require）
 */
var SUB_FORM_TYPES = ['contact_info','business_info','card_info_auth','outside_authorize','subForm']
var H5_JUMP_TYPES = ['taxLink','h5_jump','standard_tianxun_paas_auth','tianxun_paas_auth']
var API_TYPES = ['business_agency','company_seal','inqure_tax_administartion']
var CUSTOMER_TYPES = ['re_credit_living','face_verify_sign']
var INLINE_TYPES = ['navigate_h5_tax_copy']
var NATIVE_TYPES = ['checkCard','wxBill','signDoc','auth_contract','bank_bill_files','xinge_authorize']

var LABELS = {
  contact_info: '联系人信息', business_info: '经营信息', card_info_auth: '身份证认证',
  outside_authorize: '外部授权', subForm: '子表单',
  taxLink: '税务链接', h5_jump: 'H5 跳转',
  standard_tianxun_paas_auth: '天讯授权', tianxun_paas_auth: '天讯授权',
  signature: '手写签名', map: '地图选点', checkCard: '绑卡验卡',
  wxBill: '微信账单', signDoc: '签章签署', auth_contract: '授权签署',
  bank_bill_files: '流水采集', xinge_authorize: '信鸽授权',
  business_agency: '业务办理机构', company_seal: '公司印章',
  inqure_tax_administartion: '个税查询',
  re_credit_living: '活体检测', face_verify_sign: '人脸验证',
  navigate_h5_tax_copy: '复制链接',
}

function classify(taskType, taskCategory) {
  if (taskCategory === 'CUSTOMER_TASK' || CUSTOMER_TYPES.indexOf(taskType) !== -1) return 'customer'
  if (taskCategory === 'inline' || INLINE_TYPES.indexOf(taskType) !== -1) return 'inline'
  if (taskType === 'signature' || taskType === 'map') return 'native'
  if (API_TYPES.indexOf(taskType) !== -1) return 'api'
  if (H5_JUMP_TYPES.indexOf(taskType) !== -1) return 'h5'
  if (SUB_FORM_TYPES.indexOf(taskType) !== -1) return 'subForm'
  if (NATIVE_TYPES.indexOf(taskType) !== -1) return 'native'
  if (taskCategory === 'TASKS') return 'native'
  return 'subForm'
}

function isKnownTaskType(key) {
  return !!LABELS[key]
}

module.exports = {
  classify: classify,
  LABELS: LABELS,
  isKnownTaskType: isKnownTaskType,
}
