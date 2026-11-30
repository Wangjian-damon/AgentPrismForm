/**
 * 共用业务夹具 × 宿主能力缺口打标（非 Catalog）。
 * 对照 demo/public/shared-business-schema.json 主路径字段。
 * 文档：[docs/form-ui-host-integration.md](../../../../docs/form-ui-host-integration.md)
 */

export type FixtureGapSeverity =
  | 'ok-demo'
  | 'ok-static'
  | 'needs-host'
  | 'needs-prod-api'
  | 'deferred'

export interface FixtureHostGap {
  /** 稳定 id：canonicalId 或 fieldKey */
  id: string
  fieldKey: string
  type: string
  canonicalId?: string
  severity: FixtureGapSeverity
  /** 缺什么 */
  gap: string
  /** demo / Lab 当前怎么过 */
  demoNote: string
}

/** 共用夹具主路径 + 出现过的 on-demand 类型 */
export const SHARED_BUSINESS_HOST_GAPS: readonly FixtureHostGap[] = [
  {
    id: 'company-search',
    fieldKey: 'bc_company_search',
    type: 'search',
    canonicalId: 'company-search',
    severity: 'ok-demo',
    gap: 'schema.apis 未注册 searchApi id；生产需真实公司搜索服务',
    demoNote: 'fetchApi(id) + DEFAULT mock / searchSuggest / SAMPLE_COMPANY_NAMES',
  },
  {
    id: 'bc_address',
    fieldKey: 'bc_address',
    type: 'address',
    canonicalId: 'address',
    severity: 'ok-demo',
    gap: 'props 未写 linkageUrl（默认 service/geo_code）；生产换真实 geo',
    demoNote: 'formCore._linkageFetcher = createLinkageFetcher()',
  },
  {
    id: 'occupation',
    fieldKey: 'occupation',
    type: 'cascader',
    canonicalId: 'occupation',
    severity: 'ok-static',
    gap: '远程联动未默认开启；仅 initOptions 树',
    demoNote: 'Cascader 用 schema initOptions',
  },
  {
    id: 'business_license',
    fieldKey: 'business_license',
    type: 'imageUpload',
    severity: 'needs-host',
    gap: 'uploadApi 仅声明；须 uploadFile 或后续上传桥',
    demoNote: 'demo hostHandlers.uploadFile → 本地 object URL，不伪造成功调 API',
  },
  {
    id: 'verify-code',
    fieldKey: '_verifyCode_placeholder',
    type: 'verifyCode',
    severity: 'needs-host',
    gap: '共用主路径少见；出现时须 sendVerifyCode',
    demoNote: 'TdFormItem 倒计时 + 可选 sendVerifyCode；不伪造已发码',
  },
] as const

/** @deprecated 别名，兼容旧引用 */
export const FIXTURE_HOST_GAPS = SHARED_BUSINESS_HOST_GAPS

export function findGapById(id: string): FixtureHostGap | undefined {
  return SHARED_BUSINESS_HOST_GAPS.find((g) => g.id === id || g.fieldKey === id)
}

export function listGapsBySeverity(
  severity: FixtureGapSeverity | FixtureGapSeverity[],
): FixtureHostGap[] {
  const set = new Set(Array.isArray(severity) ? severity : [severity])
  return SHARED_BUSINESS_HOST_GAPS.filter((g) => set.has(g.severity))
}

export function listFixtureHostGaps(
  filter?: FixtureGapSeverity | FixtureGapSeverity[],
): FixtureHostGap[] {
  if (!filter) return [...SHARED_BUSINESS_HOST_GAPS]
  return listGapsBySeverity(filter)
}

export function fixtureGapsNeedingHostOrProd(): FixtureHostGap[] {
  return listGapsBySeverity(['needs-host', 'needs-prod-api', 'deferred'])
}
