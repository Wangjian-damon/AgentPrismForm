import {
  isSupportedControlType,
  isExplicitlyUnsupported,
  type SupportedControlType,
} from '../contracts/supported-types'

export type LabControlId =
  | 'input-control'
  | 'select-control'
  | 'cascader-control'
  | 'search-control'
  | 'address-control'
  | 'agreement-control'
  | 'date-control'
  | 'date-range-control'
  | 'slider-control'
  | 'verify-code-control'
  | 'image-upload-control'
  | 'file-upload-control'
  | 'switch-control'
  | 'radio-group-control'
  | 'checkbox-group-control'
  | 'stepper-control'
  | 'rate-control'
  | '_unsupported'

export interface ResolveControlResult {
  controlId: LabControlId
  /** 原始 schema type */
  type: string
  /** 是否落在白名单 */
  supported: boolean
  /** 白名单内时的规范化类型 */
  supportedType?: SupportedControlType
  /** 未支持时的原因码 */
  reason?: 'explicitly_unsupported' | 'unknown_type'
}

const INPUT_TYPES = new Set([
  'input',
  'textarea',
  'number',
  'idcard',
  'phone',
  'bankCard',
])

const ADDRESS_TYPES = new Set(['address', 'address5', 'addressPinyin'])

/**
 * type → lab 控件 id。
 * 未支持类型绝不映射到 input-control（禁止静默降级）。
 */
export function resolveLabControl(type: string): ResolveControlResult {
  if (!isSupportedControlType(type)) {
    if (isExplicitlyUnsupported(type)) {
      return {
        controlId: '_unsupported',
        type,
        supported: false,
        reason: 'explicitly_unsupported',
      }
    }
    return {
      controlId: '_unsupported',
      type,
      supported: false,
      reason: 'unknown_type',
    }
  }

  let controlId: LabControlId = 'input-control'
  if (type === 'select') controlId = 'select-control'
  else if (type === 'cascader') controlId = 'cascader-control'
  else if (type === 'search') controlId = 'search-control'
  else if (ADDRESS_TYPES.has(type)) controlId = 'address-control'
  else if (type === 'agreement') controlId = 'agreement-control'
  else if (type === 'date') controlId = 'date-control'
  else if (type === 'dateRange') controlId = 'date-range-control'
  else if (type === 'slider') controlId = 'slider-control'
  else if (type === 'verifyCode') controlId = 'verify-code-control'
  else if (type === 'imageUpload') controlId = 'image-upload-control'
  else if (type === 'fileUpload') controlId = 'file-upload-control'
  else if (type === 'switch') controlId = 'switch-control'
  else if (type === 'radioGroup') controlId = 'radio-group-control'
  else if (type === 'checkboxGroup') controlId = 'checkbox-group-control'
  else if (type === 'stepper') controlId = 'stepper-control'
  else if (type === 'rate') controlId = 'rate-control'
  else if (!INPUT_TYPES.has(type)) controlId = 'input-control'

  return {
    controlId,
    type,
    supported: true,
    supportedType: type,
  }
}
