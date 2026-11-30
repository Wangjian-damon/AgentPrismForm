import type { FormSchema } from '@agentprismform/core'
import type { ResolvedFormGroup } from './types'
import { resolveSchema, type ResolveOptions } from './resolve'

// ═══════════════════════════════════════════════════════════════
// useFormRender — 平台无关的核心编排函数
//
// 平台适配层 (Vue/React/小程序) 通过薄包装调用,
// 传入 fieldStates 响应式对象。
// ═══════════════════════════════════════════════════════════════

export interface FormRenderState {
  groups: ResolvedFormGroup[]
}

/**
 * 创建表单渲染状态。
 *
 * 这是一个纯函数,一次性解析 Schema → 渲染配置。
 * 后续 fieldStates 变化时,调用方需自行调用 `update()` 刷新。
 *
 * ## 增量更新优化
 *
 * `update()` 在每次 afterChange 时触发,但并非所有字段变更都需要重新解析 groups:
 *   - resolveSchema 只消费 visible / disabled 两个状态字段
 *   - value / error 的变更不影响 groups 结构
 *   - 联动可能跨 group 影响多个字段,因此不做字段级增量,但做状态级过滤
 *
 * 优化策略:
 *   1. 缓存上次 fieldStates 快照
 *   2. 比较 visible / disabled 是否有变化（浅比较）
 *   3. 如果仅 value / error 变化 → 跳过 resolveSchema（纯计算跳过）
 *   4. 如果 visible / disabled 变化 → 全量 resolve（安全第一,联动跨 group）
 *
 * @param schema - 表单 Schema
 * @param fieldStates - 响应式字段状态对象（由 FormCore 提供）
 * @param options - 解析选项
 * @returns 包含 groups 和 update 的渲染状态
 */
export function createFormRenderState(
  schema: FormSchema,
  fieldStates?: Record<string, { disabled?: boolean; visible?: boolean }>,
  options?: ResolveOptions,
): FormRenderState & { update: (fs: typeof fieldStates) => void } {
  const state: FormRenderState = {
    groups: resolveSchema(schema, fieldStates, options),
  }

  // 缓存上次用于 resolve 的 fieldStates 快照
  // 注意: 这和外部的 fieldStates 不是同一个对象,
  // 外部 fieldStates 包含 value/error 等额外字段,但 resolve 只用到 visible/disabled
  let lastResolvedFields: typeof fieldStates = fieldStates

  return {
    ...state,
    update(fs) {
      // ── 增量优化: 跳过无 visible/disabled 变化的 resolve ──
      if (fs && lastResolvedFields) {
        const prevKeys = Object.keys(lastResolvedFields)
        const nextKeys = Object.keys(fs)

        // 快速路径: key 数量相同才比较内容
        if (prevKeys.length === nextKeys.length) {
          let hasLayoutChange = false
          for (const key of nextKeys) {
            const prev = lastResolvedFields[key]
            const next = fs[key]
            // 仅比较 resolveSchema 实际使用的字段
            if (
              prev?.visible !== next?.visible ||
              prev?.disabled !== next?.disabled
            ) {
              hasLayoutChange = true
              break
            }
          }
          if (!hasLayoutChange) {
            // 仅 value / error 变化,不影响 groups 结构,跳过
            return
          }
        }
      }

      // 缓存当前快照并全量 resolve
      lastResolvedFields = fs
      state.groups = resolveSchema(schema, fs, options)
    },
  }
}
