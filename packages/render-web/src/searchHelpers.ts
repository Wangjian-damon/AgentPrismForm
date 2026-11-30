/**
 * React Web SearchControl 纯函数辅助模块（与 form-render-ui search-config 对齐）。
 * 拆分为独立 .ts 文件以方便非 JSX 环境下的单元测试直接导入。
 */

/** 根据 reqExtraKeys 组装搜索接口请求附加参数（支持 sourcePath 与 address 城市提取） */
export function buildWebSearchInjects(
  keyword: string,
  itemProps: Record<string, any> | undefined,
  fields: Record<string, { value?: any; city?: string; showValue?: string }> | undefined,
): Record<string, any> {
  const injects: Record<string, any> = { keywords: keyword }
  if (itemProps?.searchType) injects.searchType = itemProps.searchType
  const reqKeys = Array.isArray(itemProps?.reqExtraKeys) ? itemProps.reqExtraKeys : []
  for (const ek of reqKeys) {
    if (!ek || !ek.key) continue
    const sourceKey = ek.sourcePath || ek.key
    const f = fields?.[sourceKey]
    if (!f) continue
    if (ek.type === 'address') {
      const val = f.value
      const city =
        f.city ||
        (Array.isArray(val) && val[1] && typeof val[1] === 'object' && val[1].name) ||
        (Array.isArray(val) && val[0] && typeof val[0] === 'object' && val[0].name) ||
        f.showValue ||
        (typeof val === 'string' ? val : '')
      if (city) injects[ek.key] = city
      continue
    }
    if (f.value !== undefined) injects[ek.key] = f.value
  }
  return injects
}

/** 规范化搜索结果条目（支持 valueCustomKey） */
export function normalizeWebSearchOption(option: any, valueCustomKey?: string): {
  code: string
  name: string
  raw: Record<string, any>
} {
  if (typeof option === 'string') {
    return { code: option, name: option, raw: { code: option, name: option } }
  }
  const raw = option && typeof option === 'object' ? option : {}
  const nameKey = valueCustomKey || 'name'
  const name = String(raw[nameKey] ?? raw.name ?? raw.value ?? raw.label ?? '')
  const code = String(raw.code ?? raw.creditCode ?? raw.id ?? raw.value ?? name)
  return { code: code || name, name: name || code, raw }
}
