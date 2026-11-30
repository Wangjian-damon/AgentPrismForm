// ═══════════════════════════════════════════════════════════════
// 外部问答数据 → FormCore initData 适配器
// ═══════════════════════════════════════════════════════════════

import type { FormSchema, OptionItem } from '@agentprismform/core'

/** API 返回的单条问答记录 */
interface QuestionItem {
  item_key: string
  item_name: string
  answer?: any
  answered: boolean
  options?: string  // JSON 字符串
  answer_extra_json?: string  // JSON 字符串：地址结构化数据
}

/** API 返回结构 */
interface QuestionsResponse {
  success: boolean
  data: {
    items: QuestionItem[]
    all_answered: boolean
  }
}

/**
 * 将外部问答接口返回的数据转换为 FormCore.init() 所需的 initData。
 *
 * 处理逻辑：
 * - 跳过未回答的项
 * - select/cascader：尝试从 options 中将 answer(code) 解析为 {code, name} 对象
 * - 其他类型：直接使用 answer 原值
 *
 * @param items - API 返回的 items 数组
 * @param schema - 表单 Schema（用于查找 initOptions 做 code→name 映射）
 * @returns initData 对象 { [key]: value }
 */
export function questionsToInitData(
  items: QuestionItem[],
  schema: FormSchema,
): { initData: Record<string, any>; extraJsonMap: Record<string, any> } {
  // 构建 item_key → FormItem 的快速索引
  const itemMap = new Map<string, { initOptions?: OptionItem[]; type: string }>()
  for (const group of schema.groups) {
    for (const item of group.items) {
      itemMap.set(item.key, {
        initOptions: item.initOptions,
        type: item.type,
      })
    }
  }

  const initData: Record<string, any> = {}
  const extraJsonMap: Record<string, any> = {}

  for (const q of items) {
    if (!q.answered || q.answer === undefined || q.answer === null || q.answer === '') {
      continue
    }

    const schemaItem = itemMap.get(q.item_key)
    const answer = q.answer

    // answer_extra_json → 存储到 extraJsonMap（所有字段通用）
    if (q.answer_extra_json) {
      try {
        extraJsonMap[q.item_key] = JSON.parse(q.answer_extra_json)
      } catch { /* ignore parse error */ }
    }

    // address 类型 + answer_extra_json → 构建结构化地址数组
    if (
      schemaItem &&
      /^address/.test(schemaItem.type) &&
      q.answer_extra_json
    ) {
      try {
        const extra = JSON.parse(q.answer_extra_json)
        const result: { adcode: string; name: string }[] = []
        if (extra.province_code && extra.province_name) {
          result.push({ adcode: extra.province_code, name: extra.province_name })
        }
        if (extra.city_code && extra.city_name) {
          result.push({ adcode: extra.city_code, name: extra.city_name })
        }
        if (extra.district_code && extra.district_name) {
          result.push({ adcode: extra.district_code, name: extra.district_name })
        }
        initData[q.item_key] = result.length > 0 ? result : answer
      } catch {
        initData[q.item_key] = answer
      }
    } else if (
      schemaItem?.initOptions &&
      (schemaItem.type === 'select' || schemaItem.type === 'cascader')
    ) {
      initData[q.item_key] = resolveSelectValue(answer, schemaItem.initOptions, q.options)
    } else {
      initData[q.item_key] = answer
    }
  }

  return { initData, extraJsonMap }
}

/**
 * 将 answer 解析为 select 控件所需的 {code, name} 格式。
 *
 * answer 可能的情况：
 * - 字符串 "20" → 从 initOptions 中查找匹配的选项
 * - JSON 字符串 "{\"code\":\"20\",\"name\":\"大学本科\"}" → 直接解析
 * - 其他 → 原样返回
 */
function resolveSelectValue(
  answer: any,
  initOptions: OptionItem[],
  rawOptionsJson?: string,
): any {
  // 尝试解析 answer 为 JSON（可能是完整对象）
  if (typeof answer === 'string') {
    try {
      const parsed = JSON.parse(answer)
      if (parsed && typeof parsed === 'object' && parsed.code) {
        return parsed
      }
    } catch { /* 不是 JSON，继续 */ }

    // 将 options JSON 字符串解析后查找匹配
    let options = initOptions
    if (rawOptionsJson) {
      try {
        options = JSON.parse(rawOptionsJson)
      } catch { /* ignore */ }
    }

    const found = options.find(o => o.code === answer)
    if (found) return found
  }

  // 已经是对象格式，直接返回
  if (typeof answer === 'object' && answer !== null && answer.code) {
    return answer
  }

  // 兜底：原样返回
  return answer
}
