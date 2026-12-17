import { evalSafeV1, isSafeV1Expression, parseSafeV1, SAFE_V1_HELPERS } from './safeV1'
import {
  ConvertResult,
  EvaluateExpressionOptions,
  ExpressionClassifyResult,
  ExpressionError,
  DEFAULT_MAX_DEPTH,
  DEFAULT_MAX_LENGTH,
} from './types'

/** legacy/trusted only — never used for untrusted AI/import paths */
function evalLegacyTrusted(expression: string, context: Record<string, any>): any {
  const trimmed = String(expression).trim()
  const body = trimmed.startsWith('return') ? trimmed : `return ${trimmed}`
  // Provide safe-v1 helpers as non-shadowing defaults so safe-v1 is a strict subset of legacy.
  const merged = { ...SAFE_V1_HELPERS, ...context }
  const keys = Object.keys(merged)
  const values = Object.values(merged)
  // eslint-disable-next-line no-new-func
  const fn = new Function(...keys, body) as (...args: any[]) => any
  return fn(...values)
}

export {
  ExpressionError,
  DEFAULT_MAX_DEPTH,
  DEFAULT_MAX_LENGTH,
} from './types'
export type {
  ConvertResult,
  EvaluateExpressionOptions,
  ExpressionClassifyKind,
  ExpressionClassifyResult,
  ExpressionDialect,
  ExpressionTrust,
} from './types'
export { isSafeV1Expression, parseSafeV1, tokenize } from './safeV1'

/**
 * 统一表达式求值 seam。
 * - untrusted / 默认 AI 路径：仅 safe-v1
 * - trusted + legacy：兼容既有 FormCore 消费者（new Function）
 */
export function evaluateExpression(
  expression: string,
  context: Record<string, any> = {},
  options: EvaluateExpressionOptions = {},
): any {
  const trust = options.trust ?? 'untrusted'
  const dialect = options.dialect ?? (trust === 'untrusted' ? 'safe-v1' : 'legacy')

  if (trust === 'untrusted' && dialect === 'legacy') {
    throw new ExpressionError(
      'UNTRUSTED_LEGACY',
      '不可信路径禁止执行 legacy 表达式；请转换为 safe-v1 或标记为可信环境',
    )
  }

  if (dialect === 'safe-v1' || trust === 'untrusted') {
    return evalSafeV1(expression, context, {
      maxLength: options.maxLength,
      maxDepth: options.maxDepth,
    })
  }

  // trusted legacy
  try {
    return evalLegacyTrusted(expression, context)
  } catch (e: any) {
    if (e instanceof ExpressionError) throw e
    throw new ExpressionError('LEGACY_EVAL_FAILED', e?.message || 'legacy 表达式执行失败')
  }
}

export function classifyExpression(expression: string): ExpressionClassifyResult {
  if (typeof expression !== 'string' || !expression.trim()) {
    return { kind: 'legacy/untrusted', convertible: false, reason: '空表达式' }
  }
  if (isSafeV1Expression(expression)) {
    return { kind: 'safe-v1', convertible: true, safeExpression: expression }
  }
  const converted = tryConvertToSafeV1(expression)
  if (converted.ok) {
    return {
      kind: 'legacy/convertible',
      convertible: true,
      safeExpression: converted.expression,
      reason: '可自动转换为 safe-v1',
    }
  }
  return {
    kind: 'legacy/untrusted',
    convertible: false,
    reason: converted.reason,
  }
}

/**
 * 尝试把简单 DX 风格表达式转为 safe-v1（空白规范化等）。
 * 复杂/危险结构直接失败，不做静默截断。
 */
export function tryConvertToSafeV1(expression: string): ConvertResult {
  if (typeof expression !== 'string') {
    return { ok: false, reason: '表达式不是字符串' }
  }
  const trimmed = expression.trim()
  if (!trimmed) return { ok: false, reason: '空表达式' }

  // Hard reject known escapes before attempting parse
  const banned =
    /\b(Function|eval|globalThis|window|process|require|constructor|__proto__|prototype)\b|\=\>|new\s+|=>|\[[^\]]*\]|\.\s*[A-Za-z_$]/
  if (banned.test(trimmed)) {
    return { ok: false, reason: '包含不可转换的危险或成员访问语法' }
  }

  // Normalize spaced operators commonly seen in DX
  const normalized = trimmed
    .replace(/\s*===\s*/g, ' === ')
    .replace(/\s*!==\s*/g, ' !== ')
    .replace(/\s*==\s*/g, ' == ')
    .replace(/\s*!=\s*/g, ' != ')
    .replace(/\s*&&\s*/g, ' && ')
    .replace(/\s*\|\|\s*/g, ' || ')
    .replace(/\s+/g, ' ')
    .trim()

  if (!isSafeV1Expression(normalized)) {
    return { ok: false, reason: '无法解析为 safe-v1' }
  }
  try {
    parseSafeV1(normalized)
  } catch (e: any) {
    return { ok: false, reason: e?.message || '解析失败' }
  }
  return { ok: true, expression: normalized }
}

/** 扫描 Schema 中的逻辑表达式并分类（供 DX/AI 导入报告） */
export function classifySchemaExpressions(schema: any): Array<{
  path: string
  expression: string
  classification: ExpressionClassifyResult
}> {
  const out: Array<{
    path: string
    expression: string
    classification: ExpressionClassifyResult
  }> = []
  if (!schema || !Array.isArray(schema.groups)) return out

  schema.groups.forEach((group: any, gi: number) => {
    const items = group?.items
    if (!Array.isArray(items)) return
    items.forEach((item: any, ii: number) => {
      const base = `groups[${gi}].items[${ii}]`
      if (item?.defaultValueMode !== 'literal' && typeof item?.defaultValue === 'string' && looksLikeExpr(item.defaultValue)) {
        out.push({
          path: `${base}.defaultValue`,
          expression: item.defaultValue,
          classification: classifyExpression(item.defaultValue),
        })
      }
      if (typeof item?.showValueTemplate === 'string') {
        out.push({
          path: `${base}.showValueTemplate`,
          expression: item.showValueTemplate,
          classification: classifyExpression(item.showValueTemplate),
        })
      }
      if (Array.isArray(item?.rules)) {
        item.rules.forEach((rule: any, ri: number) => {
          if (rule?.type === 'logic' && typeof rule.logic === 'string') {
            out.push({
              path: `${base}.rules[${ri}].logic`,
              expression: rule.logic,
              classification: classifyExpression(rule.logic),
            })
          }
        })
      }
      if (Array.isArray(item?.relations)) {
        item.relations.forEach((rel: any, ri: number) => {
          if (typeof rel?.logic === 'string') {
            out.push({
              path: `${base}.relations[${ri}].logic`,
              expression: rel.logic,
              classification: classifyExpression(rel.logic),
            })
          }
        })
      }
    })
  })
  return out
}

function looksLikeExpr(value: string): boolean {
  return /[!=<>]|&&|\|\||\?|:|return\s|function\s|\(/.test(value)
}
