// ═══════════════════════════════════════════════════════════════
// 联动引擎 — 对标 legacy-form-core dealWithRelatedControls
// ═══════════════════════════════════════════════════════════════

import type { FieldRelation } from './types'
import { calculateValueFromLogicStr } from './utils'
import type { EvaluateExpressionOptions } from './expression'

export interface RelationInput {
  /** 当前字段 key */
  sourceKey: string
  /** 当前字段的值 */
  value: any
  /** 所有字段的状态快照 */
  formSnapshot: Record<string, { value: any; visible: boolean; disabled: boolean }>
  /** 联动配置列表 */
  relations: FieldRelation[]
  /** 表达式求值策略；默认 trusted/legacy 兼容 */
  expressionOptions?: EvaluateExpressionOptions
}

export interface RelationEffect {
  /** 目标字段 key */
  target: string
  /** 影响的属性 */
  effect: 'value' | 'visible' | 'disabled'
  /** 新值 */
  newValue: any
}

function normalizeRelationLogic(
  logic: string,
  expressionOptions?: EvaluateExpressionOptions,
): string {
  const isSafe =
    expressionOptions?.dialect === 'safe-v1' || expressionOptions?.trust === 'untrusted'
  if (!isSafe) return logic
  // Safe-v1 forbids assignment, so strip the legacy FormSchema output prefix `value = <expr>`
  // and evaluate only the pure RHS expression strictly inside safe-v1.
  return logic.replace(/^\s*value\s*=\s*(?!=)/, '')
}

/**
 * 处理联动：给定一个字段变更，计算所有受影响的目标字段
 */
export function resolveRelations(input: RelationInput): RelationEffect[] {
  const { sourceKey, value, formSnapshot, relations, expressionOptions } = input
  const results: RelationEffect[] = []

  for (const rel of relations) {
    if (rel.type === 'remote') continue // P2: remote 联动暂不处理

    const target = rel.target
    if (!target || target === sourceKey) continue // 防自引用

    // 构建 injects 上下文
    const targetSnapshot = formSnapshot[target] || { value: undefined, visible: true, disabled: false }
    const injects = {
      ...buildFormInject(formSnapshot),
      value,
      [sourceKey]: value,
      target: targetSnapshot.value,
    }

    // effect=value: 计算新值
    if (rel.effect === 'value') {
      if (rel.logic) {
        try {
          const newVal = calculateValueFromLogicStr(
            injects,
            normalizeRelationLogic(rel.logic, expressionOptions),
            expressionOptions,
          )
          if (newVal !== undefined) {
            results.push({ target, effect: 'value', newValue: newVal })
          }
        } catch { /* ignore */ }
      }
    }

    // effect=visible: 计算可见性
    if (rel.effect === 'visible') {
      if (rel.logic) {
        try {
          const newVisible = calculateValueFromLogicStr(
            injects,
            normalizeRelationLogic(rel.logic, expressionOptions),
            expressionOptions,
          )
          if (typeof newVisible === 'boolean') {
            results.push({ target, effect: 'visible', newValue: newVisible })
          }
        } catch { /* ignore */ }
      }
    }

    // effect=disabled: 计算禁用态
    if (rel.effect === 'disabled') {
      if (rel.logic) {
        try {
          const newDisabled = calculateValueFromLogicStr(
            injects,
            normalizeRelationLogic(rel.logic, expressionOptions),
            expressionOptions,
          )
          if (typeof newDisabled === 'boolean') {
            results.push({ target, effect: 'disabled', newValue: newDisabled })
          }
        } catch { /* ignore */ }
      }
    }
  }

  return results
}

/**
 * 从 formSnapshot 构建注入上下文 { key1: value1, key2: value2, ... }
 */
function buildFormInject(
  snapshot: Record<string, { value: any; visible: boolean; disabled: boolean }>
): Record<string, any> {
  const injects: Record<string, any> = {}
  for (const key of Object.keys(snapshot)) {
    const s = snapshot[key]
    injects[key] = s.value
  }
  return injects
}

/**
 * 获取需要级联处理的所有字段（B 变了影响 C，C 变了影响 D...）
 * 返回按拓扑排序的目标字段列表
 */
export function resolveRelationChain(
  sourceKey: string,
  value: any,
  allRelations: Record<string, FieldRelation[]>,
  formSnapshot: Record<string, { value: any; visible: boolean; disabled: boolean }>,
  expressionOptions?: EvaluateExpressionOptions,
): RelationEffect[] {
  const allEffects: RelationEffect[] = []
  const visited = new Set<string>()

  // 广度优先
  let queue: Array<{ key: string; value: any }> = [{ key: sourceKey, value }]

  while (queue.length > 0) {
    const next: Array<{ key: string; value: any }> = []
    for (const item of queue) {
      const rels = allRelations[item.key] || []
      const effects = resolveRelations({
        sourceKey: item.key,
        value: item.value,
        formSnapshot,
        relations: rels,
        expressionOptions,
      })

      for (const effect of effects) {
        // 去重
        const dedupKey = `${effect.target}.${effect.effect}`
        if (visited.has(dedupKey)) continue
        visited.add(dedupKey)
        allEffects.push(effect)

        // value 变更可能触发下一级联动
        if (effect.effect === 'value') {
          next.push({ key: effect.target, value: effect.newValue })
        }
      }
    }
    queue = next
  }

  return allEffects
}
