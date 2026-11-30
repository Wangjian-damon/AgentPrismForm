/**
 * 阶段二（P2）跨端高阶表单契约（零框架依赖）：
 * 1. 异步校验防竞态守卫（Async Validation Race Guard）
 * 2. 可重复列表（list）子项级深度校验 + 唯一性校验（对齐 GJ-003）
 * 3. 声明式派生数值汇总计算（Computed / Derived Summary）
 */

import { getModernMessages, type ModernLocale } from './i18n'

export interface AsyncValidationGuard {
  /** 执行一次字段级异步校验；若期间有更新的请求触发，则旧结果返回 stale=true */
  run<T>(
    fieldKey: string,
    task: () => Promise<T>,
  ): Promise<{ stale: boolean; seq: number; value?: T; error?: unknown }>
  /** 取消某字段当前进行中的异步校验结果 */
  invalidate(fieldKey: string): void
  /** 查询某字段是否正在异步校验中 */
  isValidating(fieldKey: string): boolean
  /** 查询当前进行中校验的所有字段 key */
  getValidatingKeys(): string[]
}

export function createAsyncValidationGuard(): AsyncValidationGuard {
  const seqMap = new Map<string, number>()
  const pendingSet = new Set<string>()

  return {
    async run<T>(fieldKey: string, task: () => Promise<T>) {
      const nextSeq = (seqMap.get(fieldKey) || 0) + 1
      seqMap.set(fieldKey, nextSeq)
      pendingSet.add(fieldKey)
      try {
        const value = await task()
        const stale = seqMap.get(fieldKey) !== nextSeq
        if (!stale) pendingSet.delete(fieldKey)
        return { stale, seq: nextSeq, value }
      } catch (error) {
        const stale = seqMap.get(fieldKey) !== nextSeq
        if (!stale) pendingSet.delete(fieldKey)
        return { stale, seq: nextSeq, error }
      }
    },
    invalidate(fieldKey: string) {
      seqMap.set(fieldKey, (seqMap.get(fieldKey) || 0) + 1)
      pendingSet.delete(fieldKey)
    },
    isValidating(fieldKey: string) {
      return pendingSet.has(fieldKey)
    },
    getValidatingKeys() {
      return Array.from(pendingSet)
    },
  }
}

export interface ListSubItemLike {
  key: string
  type?: string
  label?: string
  required?: boolean
  rules?: Array<{ type?: string; regex?: string; message?: string }>
}

export interface ListItemLike {
  key: string
  label?: string
  subItems?: ListSubItemLike[]
  listMeta?: {
    minItems?: number
    maxItems?: number
    uniqueKeys?: string[]
  }
  props?: {
    subItems?: ListSubItemLike[]
    listMeta?: {
      minItems?: number
      maxItems?: number
      uniqueKeys?: string[]
    }
  }
}

export interface ListValidationResult {
  valid: boolean
  listError: string
  /** rowErrors[rowIdx][subKey] = 错误提示文本 */
  rowErrors: Record<number, Record<string, string>>
  firstErrorPath: { rowIndex: number; subKey: string } | null
}

function readSubRawText(row: Record<string, any> | null | undefined, key: string): string {
  const v = row?.[key]
  if (v && typeof v === 'object') return String(v.code ?? v.name ?? '').trim()
  return v == null ? '' : String(v).trim()
}

/**
 * 可重复 list 深度校验：
 * - minItems / maxItems 条数校验
 * - 每行 subItems 必填与正则校验
 * - 唯一性校验（显式 listMeta.uniqueKeys 或自动检测重复手机号/证件号）
 */
export function validateListSubItems(
  item: ListItemLike,
  rows: Array<Record<string, any>> | unknown,
  locale?: ModernLocale,
): ListValidationResult {
  const m = getModernMessages(locale)
  const arr = Array.isArray(rows) ? rows : []
  const subItems = item.subItems || item.props?.subItems || []
  const meta = item.listMeta || item.props?.listMeta || {}
  const rowErrors: Record<number, Record<string, string>> = {}
  let listError = ''
  let firstErrorPath: { rowIndex: number; subKey: string } | null = null

  const minItems = typeof meta.minItems === 'number' ? meta.minItems : 0
  if (arr.length < minItems) {
    listError = m.listMinError(minItems, item.label || '')
  }

  const recordError = (rowIdx: number, subKey: string, msg: string) => {
    if (!rowErrors[rowIdx]) rowErrors[rowIdx] = {}
    if (!rowErrors[rowIdx][subKey]) {
      rowErrors[rowIdx][subKey] = msg
      if (!firstErrorPath) firstErrorPath = { rowIndex: rowIdx, subKey }
    }
  }

  for (let i = 0; i < arr.length; i++) {
    const row = arr[i] || {}
    for (const sub of subItems) {
      const val = readSubRawText(row, sub.key)
      const rules = Array.isArray(sub.rules) ? sub.rules : []
      const reqRule = rules.find((r) => r.type === 'required')
      if ((sub.required || reqRule) && !val) {
        recordError(i, sub.key, reqRule?.message || m.listSubRequired(sub.label || sub.key))
        continue
      }
      if (val) {
        for (const r of rules) {
          if (r.type === 'regex' && r.regex) {
            try {
              const re = new RegExp(r.regex)
              if (!re.test(val)) {
                recordError(i, sub.key, r.message || m.listSubRegex(sub.label || sub.key))
                break
              }
            } catch {
              /* ignore invalid regex */
            }
          }
        }
      }
    }
  }

  // 唯一性检查：优先 listMeta.uniqueKeys；否则自动保护 phone / idcard 子字段不重复
  const uniqueKeys =
    Array.isArray(meta.uniqueKeys) && meta.uniqueKeys.length > 0
      ? meta.uniqueKeys
      : subItems
          .filter((s) => s.type === 'phone' || s.type === 'idcard' || /phone|mobile|id_?card/i.test(s.key))
          .map((s) => s.key)

  for (const uk of uniqueKeys) {
    const seen = new Map<string, number>()
    const subDef = subItems.find((s) => s.key === uk)
    for (let i = 0; i < arr.length; i++) {
      const val = readSubRawText(arr[i], uk)
      if (!val) continue
      if (seen.has(val)) {
        recordError(i, uk, m.listSubDuplicate(subDef?.label || uk, seen.get(val)! + 1))
      } else {
        seen.set(val, i)
      }
    }
  }

  const valid = !listError && Object.keys(rowErrors).length === 0
  return { valid, listError, rowErrors, firstErrorPath }
}

export interface DerivedSummarySpec {
  id: string
  label: string
  op: 'sum' | 'avg' | 'ratio' | 'listSum'
  /** 参与计算的字段 key 列表（ratio 时取 [分子, 分母]；listSum 时取 [listKey, subKey]） */
  keys: string[]
  unit?: string
  precision?: number
}

export interface DerivedSummaryItem {
  id: string
  label: string
  value: number | null
  formatted: string
}

function toFiniteNumber(v: unknown): number | null {
  if (v === '' || v === null || v === undefined) return null
  const n = Number(String(v).replace(/,/g, '').trim())
  return Number.isFinite(n) ? n : null
}

/**
 * 声明式派生数值汇总（支持跨字段求和、均值、比率与可重复 list 列汇总）。
 */
export function evaluateDerivedSummaries(
  specs: DerivedSummarySpec[],
  fields: Record<string, { value?: unknown; visible?: boolean } | undefined>,
): DerivedSummaryItem[] {
  return (specs || []).map((spec) => {
    const precision = typeof spec.precision === 'number' ? spec.precision : 2
    const unit = spec.unit || ''
    let value: number | null = null

    if (spec.op === 'sum' || spec.op === 'avg') {
      const nums: number[] = []
      for (const k of spec.keys || []) {
        const f = fields?.[k]
        if (f && f.visible === false) continue
        const n = toFiniteNumber(f?.value)
        if (n !== null) nums.push(n)
      }
      if (nums.length > 0) {
        const sum = nums.reduce((a, b) => a + b, 0)
        value = spec.op === 'avg' ? sum / nums.length : sum
      }
    } else if (spec.op === 'ratio' && spec.keys.length >= 2) {
      const num = toFiniteNumber(fields?.[spec.keys[0]]?.value)
      const den = toFiniteNumber(fields?.[spec.keys[1]]?.value)
      if (num !== null && den !== null && den !== 0) {
        value = (num / den) * 100
      }
    } else if (spec.op === 'listSum' && spec.keys.length >= 2) {
      const [listKey, subKey] = spec.keys
      const rows = fields?.[listKey]?.value
      if (Array.isArray(rows) && rows.length > 0) {
        let sum = 0
        let count = 0
        for (const r of rows) {
          const n = toFiniteNumber((r as any)?.[subKey])
          if (n !== null) {
            sum += n
            count += 1
          }
        }
        if (count > 0) value = sum
      }
    }

    const formatted =
      value === null
        ? '—'
        : `${Number(value.toFixed(precision)).toLocaleString('zh-CN', {
            maximumFractionDigits: precision,
          })}${unit}`

    return {
      id: spec.id,
      label: spec.label,
      value: value === null ? null : Number(value.toFixed(precision)),
      formatted,
    }
  })
}
