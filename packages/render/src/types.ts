import type { FormItem } from '@agentprismform/core'
import type { IconType } from './icons'

// ═══════════════════════════════════════════════════════════════
// 渲染配置类型
// ═══════════════════════════════════════════════════════════════

/** 解析后的单个表单项渲染配置 */
export interface ResolvedFormItem {
  key: string
  type: string
  label: string
  required: boolean
  placeholder: string
  disabled: boolean
  visible: boolean
  /** 右侧图标类型 */
  rightIcon: IconType
  /** 是否隐藏标签区域 */
  hideLabel: boolean
  /** 原始 FormItem（供控件访问 initOptions / props / relations 等） */
  raw: FormItem
}

/** 解析后的分组渲染配置 */
export interface ResolvedFormGroup {
  key: string
  title?: string
  items: ResolvedFormItem[]
}

// ═══════════════════════════════════════════════════════════════
// 地址级联选择器
// ═══════════════════════════════════════════════════════════════

/** 地址级联请求参数 */
export interface FetchLinkageParams {
  province_code: string
  city_code: string
  district_code: string
  town_code?: string
}

/** 地址级联响应项 */
export interface LinkageOption {
  adcode: string
  name: string
  brother?: LinkageOption[]
}

/** 地址级联数据拉取函数签名 */
export type FetchLinkageFn = (
  params: FetchLinkageParams,
  url: string,
) => Promise<{ data: LinkageOption[] | null }>
