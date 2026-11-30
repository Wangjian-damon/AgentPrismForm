/**
 * form-render-vue 纯逻辑工具函数
 * 从 FormItem.vue 中提取的可测试纯逻辑，避免依赖 Vue 运行时。
 */
import { resolveTaskByKey } from '@agentprismform/render-task'

// ═══════════════════════════════════════════════════════════════
// FormItem — typeMap 与 effectiveItem
// ═══════════════════════════════════════════════════════════════

/**
 * 表单控件类型到组件名称的映射
 * 注：运行时代码使用 Vue 组件引用，测试仅校验映射键值。
 */
export const TYPE_MAP: Record<string, string> = {
  input: 'InputControl',
  textarea: 'InputControl',
  number: 'InputControl',
  idcard: 'InputControl',
  phone: 'InputControl',
  bankCard: 'InputControl',
  select: 'SelectControl',
  cascader: 'CascaderControl',
  address: 'AddressControl',
  address5: 'AddressControl',
  addressPinyin: 'AddressControl',
  search: 'SearchControl',
  agreement: 'AgreementControl',
  task: 'TaskControl',
  date: 'DateControl',
  dateRange: 'DateControl',
  verifyCode: 'VerifyCodeControl',
  imageUpload: 'ImageUploadControl',
  slider: 'SliderControl',
  signature: 'TaskControl',
  custom: 'InputControl',
  list: 'ListControl',
}

/** 每种类型实际对应的运行时组件名 */
export type ControlComponentName =
  | 'InputControl'
  | 'SelectControl'
  | 'CascaderControl'
  | 'AddressControl'
  | 'SearchControl'
  | 'AgreementControl'
  | 'TaskControl'
  | 'ListControl'
  | 'DateControl'
  | 'VerifyCodeControl'
  | 'ImageUploadControl'
  | 'SliderControl'

/** 所有已声明的控件类型 */
export const ALL_CONTROL_TYPES = Object.keys(TYPE_MAP)

/**
 * 根据 item.key 和 item.type 解析应该使用的控件组件名。
 *
 * 规则：
 * 1. 如果 key 命中已知 taskType → TaskControl（自动识别 task 字段）
 * 2. 否则按 TYPE_MAP[type] 返回，未匹配则回退 InputControl
 */
export function resolveControlComponentName(key: string, type: string): ControlComponentName {
  if (resolveTaskByKey(key)) return 'TaskControl'
  return (TYPE_MAP[type] as ControlComponentName) || 'InputControl'
}

/**
 * 计算 effectiveItem：将 task 相关的 taskType / taskCategory 自动注入到 item.props 中。
 *
 * @param itemKey   表单字段 key
 * @param itemType  原始 item.type（保留参数，与 Taro/RN 版签名一致）
 * @param itemProps 原始 item.raw.props
 * @returns 注入后的 props，若不命中则返回原始 props
 */
export function computeEffectiveProps(
  itemKey: string,
  _itemType: string,
  itemProps: Record<string, any>,
): Record<string, any> {
  const category = resolveTaskByKey(itemKey)
  if (!category) return itemProps

  const taskCategory =
    category === 'customer'
      ? 'CUSTOMER_TASK'
      : category === 'inline'
        ? 'inline'
        : 'TASKS'

  return {
    ...(itemProps || {}),
    taskType: itemKey,
    taskCategory,
  }
}

// ═══════════════════════════════════════════════════════════════
// FormItem — onChange 载荷标准化
// ═══════════════════════════════════════════════════════════════

/**
 * onChange 载荷标准化结果
 */
export interface NormalizedPayload {
  /** 标准化后的值 */
  value: any
  /** 事件类型 (inputChange / pickChange / searchChange 等) */
  eventType?: string
  /** 除 value 和 eventType 外的额外字段，统一归入 extraFields */
  extraFields?: Record<string, any>
}

/**
 * 将控件 change 事件的各种载荷格式标准化为统一结构。
 *
 * 支持格式：
 * - 原始值 payload = 'someString'  → { value: 'someString' }
 * - 对象 payload = { value: 'x', eventType: 'pickChange' }
 * - 带额外字段 payload = { value: 'x', eventType: 'pickChange', code: '001', name: '北京' }
 *
 * extraFields 包含除 value 和 eventType 之外的所有字段。
 */
export function normalizeControlPayload(payload: any): NormalizedPayload {
  // 非对象：直接作为 value
  if (typeof payload !== 'object' || payload === null) {
    return { value: payload }
  }

  const value = payload.value !== undefined ? payload.value : payload
  const eventType = payload.eventType

  const { value: _v, eventType: _e, ...extra } = payload
  const extraKeys = Object.keys(extra)

  if (extraKeys.length > 0) {
    return { value, eventType, extraFields: extra }
  }

  return { value, eventType }
}
