import type { FormControlType } from '@agentprismform/core'

/**
 * Lab 已实现（含真实配置可用的最小 stub）的类型白名单。
 * 哈尔滨授信 schema 覆盖：input / select / search / address / agreement。
 */
export const SUPPORTED_CONTROL_TYPES = [
  'input',
  'textarea',
  'number',
  'idcard',
  'phone',
  'bankCard',
  'select',
  'cascader',
  'search',
  'address',
  'address5',
  'addressPinyin',
  'agreement',
  'date',
  'dateRange',
  'slider',
  'verifyCode',
  'imageUpload',
  'fileUpload',
  'switch',
  'radioGroup',
  'checkboxGroup',
  'stepper',
  'rate',
] as const satisfies readonly FormControlType[]

export type SupportedControlType = (typeof SUPPORTED_CONTROL_TYPES)[number]

/**
 * 协议有、但不走 TD 原子控件的类型。
 * 必须走 _unsupported / 扩展壳，禁止静默降级为 input/textarea。
 *
 * - signature / task：宿主原生 / task 包 / webview
 * - list：重复段容器（需 list 运行时）
 * - custom：宿主插槽
 */
export const UNSUPPORTED_CONTROL_TYPES = [
  'custom',
  'signature',
  'task',
  'list',
] as const satisfies readonly FormControlType[]

export type UnsupportedControlType = (typeof UNSUPPORTED_CONTROL_TYPES)[number]

const supportedSet = new Set<string>(SUPPORTED_CONTROL_TYPES)
const unsupportedSet = new Set<string>(UNSUPPORTED_CONTROL_TYPES)

export function isSupportedControlType(type: string): type is SupportedControlType {
  return supportedSet.has(type)
}

export function isExplicitlyUnsupported(type: string): type is UnsupportedControlType {
  return unsupportedSet.has(type)
}
