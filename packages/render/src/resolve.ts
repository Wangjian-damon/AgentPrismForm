import type { FormGroup, FormItem, FormSchema } from '@agentprismform/core'
import type { ResolvedFormItem, ResolvedFormGroup } from './types'
import { getRightIcon } from './icons'
import { shouldHideLabel } from './helpers'
import { isKnownTaskType } from '@agentprismform/render-task'

// ═══════════════════════════════════════════════════════════════
// 解析 FormItem → 渲染配置
// ═══════════════════════════════════════════════════════════════

/** resolveSchema 可选参数 */
export interface ResolveOptions {
  /** 是否排除 task + agreement + 合同相关字段（AI 卡片模式默认开启，全量表单关闭） */
  excludeTaskAndAgreement?: boolean
}

/** AI 卡片模式下需要过滤的 item key（合同相关等） */
const AI_CARD_EXCLUDE_KEYS = [/contract/i]

/** 判断某个 FormItem 是否应在 AI 卡片中隐藏 */
function shouldExclude(item: FormItem): boolean {
  if (item.type === 'agreement') return true
  if (isKnownTaskType(item.key)) return true
  if (AI_CARD_EXCLUDE_KEYS.some(p => p.test(item.key))) return true
  return false
}

/**
 * 将原始 FormItem 解析为平台无关的渲染配置。
 * 消费方可以直接把 ResolvedFormItem 传给平台控件组件。
 */
export function resolveItemConfig(
  item: FormItem,
  fieldState?: { disabled?: boolean; visible?: boolean },
): ResolvedFormItem {
  return {
    key: item.key,
    type: item.type,
    label: item.label || item.key,
    required: item.required === true,
    placeholder: item.placeholder || '',
    disabled: fieldState?.disabled === true,
    visible: fieldState?.visible !== false,
    rightIcon: getRightIcon(item.type),
    hideLabel: shouldHideLabel(item),
    raw: item,
  }
}

/**
 * 将 FormSchema 的所有 groups 解析为渲染配置。
 * fieldStates 为当前表单字段状态（由 FormCore 管理）。
 */
export function resolveSchema(
  schema: FormSchema,
  fieldStates?: Record<string, { disabled?: boolean; visible?: boolean }>,
  options?: ResolveOptions,
): ResolvedFormGroup[] {
  const filter = options?.excludeTaskAndAgreement !== false
  return schema.groups.map((group: FormGroup) => ({
    key: group.key,
    title: group.title,
    items: group.items
      .filter((item: FormItem) => !filter || !shouldExclude(item))
      .map((item: FormItem) => resolveItemConfig(item, fieldStates?.[item.key])),
  }))
}
