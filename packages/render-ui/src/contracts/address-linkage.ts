/**
 * 地址级联 ↔ TDesign Cascader lazy `load`
 *
 * 数据源优先级：
 * 1. 宿主 `loadAddressChildren`
 * 2. `formCore._linkageFetcher`（demo / 生产 bridge 挂载）
 * 3. 静态 SAMPLE_AREA_OPTIONS（无 fetcher 时）
 */

export type AddressLinkageParams = {
  province_code: string
  city_code: string
  district_code: string
  town_code?: string
}

export type AddressLinkageOption = {
  adcode: string
  name: string
}

export type AddressCascaderOption = {
  label: string
  value: string
  /** true = 懒加载子级（TD Cascader load） */
  children?: AddressCascaderOption[] | true
}

export type AddressFetchFn = (
  params: AddressLinkageParams,
  url: string,
) => Promise<{ data: AddressLinkageOption[] | null }>

/** 台湾/港澳截断：无子级时 children 省略 */
const LEVEL_CAP: Record<string, number> = {
  '710000': 1,
  '810000': 2,
  '820000': 2,
}

export function mapLevelCap(adcode: string, defaultLevel = 3): number {
  return LEVEL_CAP[adcode] ?? defaultLevel
}

export function linkageToCascaderOptions(
  list: AddressLinkageOption[] | null | undefined,
  opts?: { lazy?: boolean; level?: number; maxLevel?: number },
): AddressCascaderOption[] {
  if (!list?.length) return []
  const lazy = opts?.lazy !== false
  const level = opts?.level ?? 1
  const maxLevel = opts?.maxLevel ?? 3
  return list.map((row) => {
    const value = String(row.adcode)
    const cap = mapLevelCap(value, maxLevel)
    const canGoDeeper = level < cap && level < maxLevel
    const node: AddressCascaderOption = {
      label: row.name,
      value,
    }
    if (canGoDeeper && lazy) node.children = true
    return node
  })
}

/** 根据已选路径拼 fetcher params（对齐 AddressControl） */
export function buildLinkageParams(
  selectedPath: Array<{ value: string | number }>,
): AddressLinkageParams {
  return {
    province_code: selectedPath[0] ? String(selectedPath[0].value) : '',
    city_code: selectedPath[1] ? String(selectedPath[1].value) : '',
    district_code: selectedPath[2] ? String(selectedPath[2].value) : '',
    town_code: selectedPath[3] ? String(selectedPath[3].value) : '',
  }
}

export function resolveAddressFetcher(
  hostLoad?: (
    parent: { value?: string | number; label?: string } | null,
    ctx: { url: string; level: number; path: Array<{ value: string | number; label: string }> },
  ) => Promise<AddressCascaderOption[]>,
  formCore?: { _linkageFetcher?: AddressFetchFn },
): {
  mode: 'host' | 'fetcher' | 'sample'
  fetchRoot: (url: string, maxLevel: number) => Promise<AddressCascaderOption[]>
  loadChild: (
    node: { value: string | number; label?: string },
    ctx: { url: string; path: Array<{ value: string | number; label: string }>; maxLevel: number },
  ) => Promise<AddressCascaderOption[]>
} {
  if (hostLoad) {
    return {
      mode: 'host',
      fetchRoot: async (url, _maxLevel) => {
        const list = await hostLoad(null, { url, level: 1, path: [] })
        return list.map((n) => ({
          ...n,
          children:
            n.children === true || (Array.isArray(n.children) && n.children.length)
              ? n.children
              : true,
        }))
      },
      loadChild: async (node, ctx) => {
        const path = [...ctx.path, { value: node.value, label: String(node.label || '') }]
        return hostLoad(
          { value: node.value, label: node.label },
          { url: ctx.url, level: path.length + 1, path },
        )
      },
    }
  }

  const fetcher = formCore?._linkageFetcher
  if (fetcher) {
    return {
      mode: 'fetcher',
      fetchRoot: async (url, maxLevel) => {
        const res = await fetcher(
          { province_code: '', city_code: '', district_code: '' },
          url,
        )
        return linkageToCascaderOptions(res.data, { lazy: true, level: 1, maxLevel })
      },
      loadChild: async (node, ctx) => {
        const path = [...ctx.path, { value: node.value, label: String(node.label || '') }]
        const params = buildLinkageParams(path)
        const res = await fetcher(params, ctx.url)
        if (res.data === null) return []
        return linkageToCascaderOptions(res.data, {
          lazy: true,
          level: path.length + 1,
          maxLevel: ctx.maxLevel,
        })
      },
    }
  }

  return {
    mode: 'sample',
    fetchRoot: async () => [],
    loadChild: async () => [],
  }
}
