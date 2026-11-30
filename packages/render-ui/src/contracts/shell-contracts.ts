import type { FormControlType } from '@agentprismform/core'
import { resolveTdMapping } from '../tdesign/mapping'

/**
 * 已接 TD 生产壳的类型族（小程序 vendor + Vue TdFormItem）。
 * 不含仍为 stub / 宿主扩展的类型。
 */
export const TD_WIRED_SHELL_TYPES = [
  'input',
  'textarea',
  'number',
  'idcard',
  'phone',
  'bankCard',
  'select',
  'date',
  'dateRange',
  'agreement',
  'address',
  'address5',
  'addressPinyin',
] as const satisfies readonly FormControlType[]

export type TdWiredShellType = (typeof TD_WIRED_SHELL_TYPES)[number]

/** 值形状与典型 eventType — 文档 / 测试共用 */
export interface ShellTypeContract {
  type: TdWiredShellType | readonly FormControlType[]
  tdComponent: string
  valueShape: string
  eventTypes: readonly string[]
  notes?: string
}

export const TD_WIRED_SHELL_CONTRACTS: readonly ShellTypeContract[] = [
  {
    type: ['input', 'phone', 'number', 'idcard', 'bankCard'],
    tdComponent: 'Input',
    valueShape: 'string',
    eventTypes: ['inputChange', 'inputBlur'],
    notes: 'blur 可 trim；errMsg/warningMsg → TD tips/status',
  },
  {
    type: 'textarea',
    tdComponent: 'Textarea',
    valueShape: 'string',
    eventTypes: ['inputChange', 'inputBlur'],
  },
  {
    type: 'select',
    tdComponent: 'Picker',
    valueShape: '{ code, name }',
    eventTypes: [],
    notes: '默认完整 FormCore 管线；远程枚举走 fetchAPI',
  },
  {
    type: 'date',
    tdComponent: 'DateTimePicker',
    valueShape: 'string',
    eventTypes: [],
  },
  {
    type: 'dateRange',
    tdComponent: 'DateTimePicker',
    valueShape: '[start, end] string[]',
    eventTypes: [],
    notes: '双轮选择；Calendar range 后置',
  },
  {
    type: 'agreement',
    tdComponent: 'Checkbox',
    valueShape: 'boolean | ""',
    eventTypes: [],
  },
  {
    type: ['address', 'address5', 'addressPinyin'],
    tdComponent: 'Cascader',
    valueShape: '[{ code, name }, ...]',
    eventTypes: ['pickChange'],
    notes:
      'loadAddressChildren → formCore._linkageFetcher → SAMPLE_AREA_OPTIONS；extraFields 含省市区',
  },
]

/**
 * 需真实宿主注入后才升生产的类型 — 禁止目录式先铺 TD。
 */
/** search / address 已接 FormCore 或宿主三级；下列仍需真实宿主或完整树再升生产 */
export const ON_DEMAND_HOST_CONTROL_TYPES = [
  'cascader',
  'verifyCode',
  'imageUpload',
] as const satisfies readonly FormControlType[]

export type OnDemandHostControlType = (typeof ON_DEMAND_HOST_CONTROL_TYPES)[number]

/** 规范组件就绪度：ready 可引用；partial 可演示；stub 仅占位 */
export type CanonicalReadiness = 'ready' | 'partial' | 'stub'

export interface CanonicalBusinessContract {
  canonicalId: string
  label: string
  primaryFieldKey: string
  /** 夹具 / 主变体 type */
  primaryType: FormControlType
  /** 允许的 type 集合（短表） */
  types: readonly FormControlType[]
  readiness: CanonicalReadiness
  /** 合并歧义提示 */
  ambiguityNote?: string
  /** partial/stub 原因 */
  readinessNote?: string
}

/** 9 个规范共用业务组件 — 可引用契约，非已发布 Catalog */
export const CANONICAL_BUSINESS_CONTRACTS: readonly CanonicalBusinessContract[] = [
  {
    canonicalId: 'person-name',
    label: '姓名',
    primaryFieldKey: 'contact_name',
    primaryType: 'input',
    types: ['input'],
    readiness: 'ready',
  },
  {
    canonicalId: 'mobile-phone',
    label: '手机号',
    primaryFieldKey: 'contact_mobile',
    primaryType: 'input',
    types: ['input'],
    readiness: 'ready',
  },
  {
    canonicalId: 'email',
    label: '邮箱',
    primaryFieldKey: 'email',
    primaryType: 'input',
    types: ['input'],
    readiness: 'ready',
  },
  {
    canonicalId: 'identity-number',
    label: '身份证号 / 证件号码',
    primaryFieldKey: 'spouse_id_card_no',
    primaryType: 'input',
    types: ['input'],
    readiness: 'ready',
  },
  {
    canonicalId: 'company-search',
    label: '公司名称搜索',
    primaryFieldKey: 'company',
    primaryType: 'search',
    types: ['search', 'input'],
    readiness: 'ready',
    readinessNote:
      'demo mock searchApi 已签字可演示；生产宿主另验真实 API / extraResKeys',
  },
  {
    canonicalId: 'address',
    label: '地址',
    primaryFieldKey: 'address',
    primaryType: 'address',
    types: ['address', 'input'],
    readiness: 'ready',
    readinessNote:
      'demo _linkageFetcher mock 已签字可演示；生产宿主换真实 geo API',
  },
  {
    canonicalId: 'industry',
    label: '行业',
    primaryFieldKey: 'industry_type',
    primaryType: 'select',
    types: ['select', 'input'],
    readiness: 'ready',
  },
  {
    canonicalId: 'occupation',
    label: '职业',
    primaryFieldKey: 'occupation',
    primaryType: 'cascader',
    types: ['cascader', 'select'],
    readiness: 'partial',
    readinessNote: '依赖 initOptions 树；远程联动未默认开启',
  },
  {
    canonicalId: 'contact-relation',
    label: '联系人关系',
    primaryFieldKey: 'contact_type',
    primaryType: 'select',
    types: ['select'],
    readiness: 'ready',
  },
]

/** job_category 不得仅凭字段键合并到 industry / occupation */
export const CANONICAL_MERGE_AMBIGUITIES = [
  {
    fieldKey: 'job_category',
    candidates: ['industry', 'occupation'] as const,
    reason: '真实样本中同时出现行业、职业、行职业等标签和不同数据形态，不能仅凭字段键合并。',
  },
] as const

export function isTdWiredShellType(type: string): type is TdWiredShellType {
  return (TD_WIRED_SHELL_TYPES as readonly string[]).includes(type)
}

export function isOnDemandHostControlType(type: string): type is OnDemandHostControlType {
  return (ON_DEMAND_HOST_CONTROL_TYPES as readonly string[]).includes(type)
}

/** 断言已接壳在 SCHEMA_TO_TD_MAP 中有对应组件（dateRange 允许 stub 双轮） */
export function assertWiredShellMappings(): string[] {
  const problems: string[] = []
  for (const t of TD_WIRED_SHELL_TYPES) {
    const m = resolveTdMapping(t)
    if (!m) {
      problems.push(`${t}: missing SCHEMA_TO_TD_MAP`)
      continue
    }
    if (t === 'dateRange') {
      if (m.status !== 'implemented' && m.status !== 'stub') {
        problems.push(`${t}: expected implemented|stub, got ${m.status}`)
      }
      continue
    }
    if (m.status !== 'implemented') {
      problems.push(`${t}: expected implemented, got ${m.status}`)
    }
  }
  return problems
}
