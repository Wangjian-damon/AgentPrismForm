import type { OptionItem } from '@agentprismform/core'

export interface PreviewLinkageOption {
  adcode: string
  name: string
  brother?: PreviewLinkageOption[]
}

export type PreviewFetchLinkageFn = (
  params: {
    province_code: string
    city_code: string
    district_code: string
    town_code?: string
  },
  url: string,
) => Promise<{ data: PreviewLinkageOption[] | null }>

/** 预览用精简省市区（无宿主 _linkageFetcher 时兜底，不伪装生产数据源） */
const MOCK: Record<string, PreviewLinkageOption[]> = {
  root: [
    { adcode: '110000', name: '北京市' },
    { adcode: '310000', name: '上海市' },
    { adcode: '440000', name: '广东省' },
    { adcode: '710000', name: '台湾省' },
    { adcode: '810000', name: '香港特别行政区' },
  ],
  '110000': [{ adcode: '110100', name: '北京市' }],
  '110100': [
    { adcode: '110101', name: '东城区' },
    { adcode: '110105', name: '朝阳区' },
    { adcode: '110108', name: '海淀区' },
  ],
  '310000': [{ adcode: '310100', name: '上海市' }],
  '310100': [
    { adcode: '310101', name: '黄浦区' },
    { adcode: '310104', name: '徐汇区' },
  ],
  '440000': [
    { adcode: '440100', name: '广州市' },
    { adcode: '440300', name: '深圳市' },
  ],
  '440100': [
    { adcode: '440103', name: '荔湾区' },
    { adcode: '440106', name: '天河区' },
  ],
  '440300': [
    { adcode: '440303', name: '罗湖区' },
    { adcode: '440305', name: '南山区' },
  ],
  // 台湾一级截断；港澳二级截断
  '710000': [],
  '810000': [{ adcode: '810001', name: '香港岛' }],
  '810001': [],
}

/**
 * createPreviewAddressFetcher（预览地址拉取）
 * 仅供本机试填；data=null 表示层级结束。
 */
export function createPreviewAddressFetcher(options?: OptionItem[]): PreviewFetchLinkageFn {
  const tree: Record<string, PreviewLinkageOption[]> = {}
  function indexOptions(parent: string, children: OptionItem[]) {
    tree[parent] = children.map(option => ({ adcode: String(option.code), name: option.name }))
    for (const option of children) {
      if (option.child?.length) indexOptions(String(option.code), option.child)
    }
  }
  if (options?.length) indexOptions('root', options)

  return async (params) => {
    await new Promise((r) => setTimeout(r, 80))
    const parent =
      params.district_code ||
      params.city_code ||
      params.province_code ||
      'root'
    const list = (options?.length ? tree : MOCK)[parent]
    if (!list || list.length === 0) return { data: null }
    return { data: list }
  }
}
