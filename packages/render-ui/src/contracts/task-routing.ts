/**
 * 外跳任务与签名路由契约 — 供 Vue / Web / 小程序 TD 壳统一识别。
 *
 * 存量接口下发的外部任务常以 `type: "input" | "slider"` + `props.taskType`
 * 或已知任务字段 key（如 signature / business_agency / taxLink）出现。
 * 必须排除 `address / address5 / addressPinyin` 上附带的 `taskType: "map"` 快捷图标，
 * 避免误拦截地址控件。
 */

import { getModernMessages, type ModernLocale } from './i18n'

export interface ResolvedTaskMeta {
  isTask: true
  taskType: string
  taskCategory: string
  label: string
}

const ADDRESS_TYPES = new Set(['address', 'address5', 'addressPinyin'])

export const TASK_TYPE_LABELS: Record<string, string> = {
  signature: '手写签名',
  business_agency: '业务办理机构',
  taxLink: '税务授权',
  taxLInk: '税务授权',
  tianxun_paas_auth: '天讯授权',
  standard_tianxun_paas_auth: '天讯授权',
  re_credit_living: '活体检测',
  face_verify_sign: '人脸核身签署',
  company_seal: '公司印章',
  houseDataSource: '房产数据源授权',
  owner_list: '关联方信息',
  navigate_h5_tax_copy: '复制税务链接',
  inqure_tax_administartion: '税务查询',
  h5_jump: 'H5 跳转',
  xinge_authorize: '信鸽授权',
  business_info: '经营信息',
  contact_info: '联系人信息',
  card_info_auth: '身份证认证',
  outside_authorize: '外部授权',
  subForm: '子表单',
  checkCard: '绑卡验卡',
  wxBill: '微信账单',
  signDoc: '签章签署',
  auth_contract: '授权签署',
  bank_bill_files: '流水采集',
  map: '地图选点',
}

export const KNOWN_TASK_KEYS = new Set<string>(
  Object.keys(TASK_TYPE_LABELS).filter((k) => k !== 'map'),
)

function inferTaskCategory(taskType: string): string {
  if (taskType === 're_credit_living' || taskType === 'face_verify_sign') return 'CUSTOMER_TASK'
  if (taskType === 'navigate_h5_tax_copy') return 'inline'
  return 'TASKS'
}

/**
 * 判断表单项是否应路由到外跳任务壳。
 * 返回 null 表示按常规 item.type 渲染。
 */
export function resolveTaskMeta(item: {
  key?: string
  type?: string
  props?: Record<string, any>
} | null | undefined): ResolvedTaskMeta | null {
  if (!item) return null
  const type = String(item.type || '')
  if (ADDRESS_TYPES.has(type)) return null

  const props = item.props || {}
  const propTaskType = typeof props.taskType === 'string' ? props.taskType.trim() : ''
  const propTaskCategory = typeof props.taskCategory === 'string' ? props.taskCategory.trim() : ''
  const key = String(item.key || '')

  if (type === 'task' || type === 'signature') {
    const taskType = propTaskType || (type === 'signature' ? 'signature' : key || 'subForm')
    return {
      isTask: true,
      taskType,
      taskCategory: propTaskCategory || inferTaskCategory(taskType),
      label: TASK_TYPE_LABELS[taskType] || '外跳任务',
    }
  }

  if (propTaskType || propTaskCategory) {
    const taskType = propTaskType || key || 'subForm'
    return {
      isTask: true,
      taskType,
      taskCategory: propTaskCategory || inferTaskCategory(taskType),
      label: TASK_TYPE_LABELS[taskType] || '外跳任务',
    }
  }

  if (key && KNOWN_TASK_KEYS.has(key)) {
    return {
      isTask: true,
      taskType: key,
      taskCategory: inferTaskCategory(key),
      label: TASK_TYPE_LABELS[key] || '外跳任务',
    }
  }

  return null
}

export function isTaskValueCompleted(field: { value?: any; showValue?: string } | null | undefined): boolean {
  if (!field) return false
  const v = field.value
  if (v === true) return true
  if (typeof v === 'string') return v.trim().length > 0
  if (typeof v === 'number') return Number.isFinite(v)
  if (Array.isArray(v)) return v.length > 0
  if (v && typeof v === 'object') {
    return Object.values(v).some(
      (val) => val !== undefined && val !== null && String(val).trim().length > 0,
    )
  }
  return Boolean(field.showValue && String(field.showValue).trim())
}

export function formatTaskStatusText(
  meta: ResolvedTaskMeta,
  field: { value?: any; showValue?: string } | null | undefined,
  locale?: ModernLocale,
): string {
  const m = getModernMessages(locale)
  if (field?.showValue && String(field.showValue).trim()) return String(field.showValue).trim()
  if (field?.value && typeof field.value === 'object' && field.value.name && String(field.value.name).trim()) {
    return String(field.value.name).trim()
  }
  if (isTaskValueCompleted(field)) return m.taskCompleted
  if (meta.taskType === 'signature') return m.taskGoSignature
  if (meta.taskType === 'map') return m.taskGoMap
  return m.taskGoDefault
}
