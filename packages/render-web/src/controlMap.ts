/**
 * form-render-web 控件类型 → 组件名映射
 * 与 Vue TYPE_MAP 对齐；供 FormItem 与单测共用。
 */

export type WebControlName =
  | 'InputControl'
  | 'SelectControl'
  | 'CascaderControl'
  | 'AddressControl'
  | 'SearchControl'
  | 'AgreementControl'
  | 'ListControl'
  | 'DateControl'
  | 'VerifyCodeControl'
  | 'ImageUploadControl'
  | 'FileUploadControl'
  | 'SliderControl'
  | 'SwitchControl'
  | 'ChoiceGroupControl'
  | 'StepperControl'
  | 'RateControl'
  | 'ExtensionControl'

/** 表单控件类型到 Web 控件组件名 */
export const CONTROL_MAP: Record<string, WebControlName> = {
  input: 'InputControl',
  textarea: 'InputControl',
  number: 'InputControl',
  idcard: 'InputControl',
  phone: 'InputControl',
  bankCard: 'InputControl',
  custom: 'ExtensionControl',
  signature: 'ExtensionControl',
  task: 'ExtensionControl',
  select: 'SelectControl',
  cascader: 'CascaderControl',
  address: 'AddressControl',
  address5: 'AddressControl',
  addressPinyin: 'AddressControl',
  search: 'SearchControl',
  agreement: 'AgreementControl',
  list: 'ListControl',
  date: 'DateControl',
  dateRange: 'DateControl',
  verifyCode: 'VerifyCodeControl',
  imageUpload: 'ImageUploadControl',
  fileUpload: 'FileUploadControl',
  slider: 'SliderControl',
  switch: 'SwitchControl',
  radioGroup: 'ChoiceGroupControl',
  checkboxGroup: 'ChoiceGroupControl',
  stepper: 'StepperControl',
  rate: 'RateControl',
}

export function resolveWebControlName(type: string): WebControlName {
  return CONTROL_MAP[type] || 'InputControl'
}
