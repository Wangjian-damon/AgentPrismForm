/**
 * Task 分类工具
 * 从 registry 读取 uiCategory，消除硬编码 Set 的冗余
 */
import type { TaskUICategory } from './types'
import { taskRegistry } from './registry'

/**
 * 根据 FormItem 的 props.taskType / props.taskCategory 返回 UI 分类。
 * 用于 TaskControl 选择渲染哪个子组件。
 *
 * 分类逻辑：优先从 taskRegistry 读取 uiCategory；
 * 未命中则根据 taskCategory 回退，最后默认 subForm。
 */
export function classifyTask(props: Record<string, any> | null | undefined): TaskUICategory {
  const taskType = (props?.taskType as string) || ''
  const taskCategory = (props?.taskCategory as string) || ''

  // 1. 注册表命中 → 以 uiCategory 为准
  const meta = taskRegistry[taskType]
  if (meta) {
    return meta.uiCategory
  }

  // 2. 未命中注册表 → 根据 taskCategory 回退
  if (taskCategory === 'CUSTOMER_TASK') return 'customer'
  if (taskCategory === 'inline') return 'inline'
  if (taskCategory === 'TASKS') return 'native'

  // 3. 默认 fallback
  return 'subForm'
}

// ═══════════════════════════════════════════════════════════════
// key → task 自动匹配（从 registry 动态构建）
// ═══════════════════════════════════════════════════════════════

/** 从 registry 构建 key → uiCategory 映射（惰性求值） */
let _keyToCategory: Record<string, TaskUICategory> | null = null

function getKeyToCategory(): Record<string, TaskUICategory> {
  if (!_keyToCategory) {
    _keyToCategory = {}
    for (const [taskType, meta] of Object.entries(taskRegistry)) {
      _keyToCategory[taskType] = meta.uiCategory
    }
  }
  return _keyToCategory
}

/**
 * 检查 key 是否命中 TaskType 枚举值。
 * 命中时返回对应的 UI 分类，供渲染层覆盖控件类型为 task。
 */
export function resolveTaskByKey(key: string): TaskUICategory | null {
  return getKeyToCategory()[key] || null
}

// ═══════════════════════════════════════════════════════════════
// 标签映射
// ═══════════════════════════════════════════════════════════════

export const TASK_TYPE_LABELS: Record<string, string> = {
  contact_info: '联系人信息', business_info: '经营信息',
  card_info_auth: '身份证认证', outside_authorize: '外部授权', subForm: '子表单',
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

export const TASK_CATEGORY_LABELS: Record<string, string> = {
  TASKS: '外跳任务',
  CUSTOMER_TASK: '本地检测',
  inline: '内联操作',
}

// ─── 回写工具 ──────────────────────────────────────────────────

/** 任务完成后将结果写回 FormCore */
export function completeTask(formCore: any, key: string, result: any) {
  formCore.setControlData(key, result, { skipJump: true })
}
