/**
 * Search 控件配置契约（半页）。
 *
 * Schema：`item.props.searchApi` / `searchType` / `reqExtraKeys` /
 * `valueCustomKey` / `extraResKeys`（见 @agentprismform/core ControlProps）。
 * 可选扩展：`debounceMs` / `minChars` / `allowFreeText`（未进 ControlProps 类型时仍可读）。
 *
 * 请求优先级：
 * 1. `formCore.fetchApi(searchApi, { keywords, searchType, ...reqExtra })`
 * 2. 宿主 `searchSuggest(query, { item })`
 * 3. Lab 本地样例（公司名）
 *
 * 回填：选中 → `{ code, name }` + `extraResKeys`；自由输入（默认允许）blur → `{ name, code: name }`，
 * eventType=`searchChange`。
 *
 * UI：对齐 tdesign-mobile-vue Search（shape=square，resultList 为 name 列表）。
 */

export const SEARCH_DEFAULTS = {
  debounceMs: 300,
  minChars: 1,
  allowFreeText: true,
  shape: 'square' as const,
} as const

export type SearchReqExtraKey = { type?: string; key: string; sourcePath?: string }

export type SearchResultOption = {
  code: string
  name: string
  /** 原始行，便于 extraResKeys 取值 */
  raw?: Record<string, unknown>
}

export function resolveSearchDebounceMs(props?: { debounceMs?: number }): number {
  const n = props?.debounceMs
  return typeof n === 'number' && n >= 0 ? n : SEARCH_DEFAULTS.debounceMs
}

export function resolveSearchMinChars(props?: { minChars?: number }): number {
  const n = props?.minChars
  return typeof n === 'number' && n >= 0 ? n : SEARCH_DEFAULTS.minChars
}

/** 从 fetchApi / 宿主返回值抽出列表 */
export function extractSearchList(res: unknown): any[] {
  if (Array.isArray(res)) return res
  if (res && typeof res === 'object') {
    const o = res as Record<string, unknown>
    if (Array.isArray(o.data)) return o.data
    if (Array.isArray(o.list)) return o.list
    if (o.data && typeof o.data === 'object' && Array.isArray((o.data as any).list)) {
      return (o.data as any).list
    }
  }
  return []
}

/**
 * 规范化联想项。
 * `valueCustomKey`：用该字段作为展示名（默认 name）。
 */
export function normalizeSearchResults(
  res: unknown,
  opts?: { valueCustomKey?: string },
): SearchResultOption[] {
  const nameKey = opts?.valueCustomKey || 'name'
  return extractSearchList(res)
    .map((row) => {
      if (row == null) return null
      if (typeof row === 'string') {
        return { code: row, name: row, raw: { name: row, code: row } }
      }
      if (typeof row !== 'object') return null
      const r = row as Record<string, unknown>
      const name = String(r[nameKey] ?? r.name ?? r.label ?? '')
      const code = String(r.code ?? r.value ?? r.id ?? name)
      if (!name && !code) return null
      return { code: code || name, name: name || code, raw: r }
    })
    .filter(Boolean) as SearchResultOption[]
}

/** 选中项 → FormCore 值；extraResKeys 合并进 value 对象 */
export function mapSearchPickToValue(
  opt: SearchResultOption,
  extraResKeys?: string[],
): Record<string, unknown> {
  const value: Record<string, unknown> = { code: opt.code, name: opt.name }
  const raw = opt.raw || {}
  for (const k of extraResKeys || []) {
    if (k === 'code' || k === 'name') continue
    if (k in raw) value[k] = raw[k]
  }
  return value
}

export function mapFreeTextToSearchValue(text: string): { code: string; name: string } | '' {
  const name = (text || '').trim()
  if (!name) return ''
  return { name, code: name }
}

/** 组装 fetchApi injects：keywords + searchType + reqExtraKeys 对应表单字段值 */
export function buildSearchFetchInjects(
  keywords: string,
  props?: {
    searchType?: string
    reqExtraKeys?: SearchReqExtraKey[]
  },
  fields?: Record<
    string,
    { value?: unknown; city?: string; showValue?: string } | undefined
  >,
): Record<string, unknown> {
  const injects: Record<string, unknown> = { keywords }
  if (props?.searchType) injects.searchType = props.searchType
  for (const ek of props?.reqExtraKeys || []) {
    const key = ek?.key
    if (!key) continue
    const sourceKey = ek.sourcePath || key
    const field = fields?.[sourceKey]
    if (!field) continue
    if (ek.type === 'address') {
      const val = field.value
      const city =
        field.city ||
        (Array.isArray(val) && val[1] && typeof val[1] === 'object' && (val[1] as any).name) ||
        (Array.isArray(val) && val[0] && typeof val[0] === 'object' && (val[0] as any).name) ||
        field.showValue ||
        (typeof val === 'string' ? val : '')
      if (city) injects[key] = city
      continue
    }
    if (field.value !== undefined) injects[key] = field.value
  }
  return injects
}

export function resolveAllowFreeText(props?: { allowFreeText?: boolean }): boolean {
  if (props && typeof props.allowFreeText === 'boolean') return props.allowFreeText
  return SEARCH_DEFAULTS.allowFreeText
}
