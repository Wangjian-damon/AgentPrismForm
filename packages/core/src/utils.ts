// ═══════════════════════════════════════════════════════════════
// 共享工具函数 — 对标 legacy-form-core utils
// ═══════════════════════════════════════════════════════════════

import {
  evaluateExpression,
  type EvaluateExpressionOptions,
} from './expression'

/**
 * 从形参名数组 + 表达式字符串生成可执行函数
 * 对标原系统的 generateFunctionFromStr
 *
 * @deprecated 新代码请使用 evaluateExpression；AI/不可信路径禁止调用本函数。
 */
export function generateFunctionFromStr(
  args: string[],
  body: string
): (...values: any[]) => any {
  try {
    const trimmed = body.trim()
    const expression = trimmed.startsWith('return') ? trimmed : `return ${trimmed}`
    return new Function(...args, expression) as (...values: any[]) => any
  } catch {
    return () => undefined
  }
}

/**
 * 根据 injects 对象执行逻辑表达式
 * 对标原系统的 calculateValueFromLogicStr
 *
 * 默认 trust=trusted + dialect=legacy，保持既有运行时兼容。
 * Studio / AI / 不可信预览应显式传入 { trust: 'untrusted' } 或直接调用 evaluateExpression。
 */
export function calculateValueFromLogicStr(
  injects: Record<string, any>,
  logic: string,
  options?: EvaluateExpressionOptions,
): any {
  try {
    return evaluateExpression(logic, injects || {}, {
      trust: options?.trust ?? 'trusted',
      dialect: options?.dialect ?? 'legacy',
      maxLength: options?.maxLength,
      maxDepth: options?.maxDepth,
    })
  } catch {
    return undefined
  }
}

export { evaluateExpression } from './expression'
export type { EvaluateExpressionOptions } from './expression'

/**
 * 字符串字节长度（中文算2字节）
 */
export function getByteLen(str: any): number {
  if (str == null) return 0
  if (typeof str !== 'string') str = String(str)
  return str.replace(/[^\x00-\xff]/g, '01').length
}

/**
 * 深度克隆
 */
export function cloneObj<T>(obj: T): T {
  try {
    return JSON.parse(JSON.stringify(obj))
  } catch {
    return obj
  }
}

/**
 * 判断是否有效值（非 null/undefined，非空数组）
 */
export function isValidValue(value: any): boolean {
  if (value == null) return false
  if (Array.isArray(value) && value.length === 0) return false
  return true
}

/**
 * 类型转换 — 对标 adjustValueType
 */
export function adjustValueType(value: any, valueType?: string): any {
  switch (valueType) {
    case 'number':
      return Number(value) || 0
    case 'string':
      return String(value ?? '')
    case 'boolean':
      return value === '0' ? false : !!value
    case 'object':
      return value && typeof value === 'object' ? value : {}
    case 'array':
      return Array.isArray(value) ? value : []
    case 'no':
    default:
      return value
  }
}

/**
 * 从树结构中按 code 查找路径
 */
export function findNodePath(
  data: any[],
  targetCode: string
): any[] {
  function search(
    node: any,
    path: any[]
  ): any[] | null {
    const current = [...path, { code: node.code, name: node.name }]
    if (node.code === targetCode) return current
    if (node.child) {
      for (const child of node.child) {
        const found = search(child, current)
        if (found) return found
      }
    }
    return null
  }

  for (const item of data) {
    const found = search(item, [])
    if (found) return found
  }
  return []
}
