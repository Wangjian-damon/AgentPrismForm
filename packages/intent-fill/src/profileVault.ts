import type { FormItem, FormSchema } from '@agentprismform/core'
import { classifyFieldPolicy, collectSchemaItems, isEmptyFieldValue, resolveSliceFieldOptions } from './slicer'
import type { DictionaryBundle, FieldPolicyResolver, FormCoreLike } from './types'

export type SemanticSlotId =
  | 'person.name'
  | 'contact.phone'
  | 'contact.email'
  | 'contact.wechat'
  | 'person.address'
  | 'person.city'
  | 'person.education'
  | 'person.degree'
  | 'person.marriage'
  | 'person.housing'
  | 'person.workStatus'
  | 'person.jobTitle'
  | 'person.workStartYear'
  | 'org.name'
  | 'org.address'
  | 'org.phone'
  | 'org.type'
  | 'emergency.name'
  | 'emergency.phone'
  | 'emergency.relation'

/** 领域适配包可扩展的命名空间语义槽标识（如 `fintech.credit_code`、`healthcare.allergy`） */
export type CustomSemanticSlotId = `${string}.${string}`
export type AnySemanticSlotId = SemanticSlotId | CustomSemanticSlotId
export type SemanticSlotResolver = (item: FormItem) => AnySemanticSlotId | string | null | undefined

export interface StoredProfileEntry {
  value: unknown
  displayLabel?: string
  updatedAt: string
}

export interface SemanticProfileSnapshot {
  version: 1
  slots: Partial<Record<AnySemanticSlotId, StoredProfileEntry>>
  exactKeys: Record<string, StoredProfileEntry>
}

export interface ProfileStorageAdapter {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

export interface RecallPreviewItem {
  key: string
  label: string
  value: unknown
  displayValue: string
  slot: AnySemanticSlotId | null
  matchedBy: 'semantic' | 'exact_key'
  currentlyVisible: boolean
}

export interface SemanticProfileVaultOptions {
  storage?: ProfileStorageAdapter
  storageKey?: string
  /** 默认 false：严禁把身份证号/银行卡号/密码等高敏感凭证存入通用跨表记忆 */
  allowHighSensitivity?: boolean
  /** 领域包扩展语义槽推断器（仍受高敏红线与 forbidden 拦截保护） */
  slotResolvers?: SemanticSlotResolver[]
  /** 可选自定义字段策略分类器（用于过滤领域自定义主权红线项） */
  policyResolver?: FieldPolicyResolver
}

const DEFAULT_VAULT_STORAGE_KEY = 'apf_semantic_profile_vault_v1'

const HIGH_SENSITIVITY_RE =
  /(id_?card|identity_?no|cert_?no|passport|bank_?card|card_?no|account_?no|password|passwd|cvv|pin_?code|身份证|证件号|护照|银行卡|卡号|密码)/i

const TRANSACTION_SPECIFIC_RE =
  /(sms_?code|verify_?code|captcha|otp|nps|score|rating|feedback|comment|remark|note|reason|symptom|complaint|ticket_?tier|attendee|quantity|count|team_?mode|team_?size|need_?invoice|invoice_?title|visit_?date|appointment|check_?in|check_?out|budget|amount|price|验证码|评分|打分|反馈|建议|备注|说明|症状|票种|人数|参赛方式|是否开票|预约时间|日期|金额)/i

const EMERGENCY_HINT_RE = /(emergency|urgent|contact_?person|contact_?type|contact_?name|contact_?mobile|contact_?phone|紧急|联系人|亲属)/i
const SPOUSE_HINT_RE = /(spouse|partner|wife|husband|配偶|伴侣|爱人)/i
const ORG_HINT_RE = /(company|employer|enterprise|merchant|vendor|org|unit|work_?unit|firm|公司|单位|企业|商户|机构)/i

/**
 * 行业无关的通用语义槽推断：
 * 根据任意 FormItem 的 type / key / label 自动归类至标准语义槽，
 * 严禁包含主权红线项（协议/签名/上传/验证码）与单次交易项（评分/日期/人数等）。
 */
export function inferSemanticSlot(
  item: FormItem,
  options: {
    allowHighSensitivity?: boolean
    slotResolvers?: SemanticSlotResolver[]
    policyResolver?: FieldPolicyResolver
  } = {},
): AnySemanticSlotId | null {
  const policy = classifyFieldPolicy(item, new Set(), null, { policyResolver: options.policyResolver })
  if (policy === 'forbidden') return null
  if (item.type === 'switch' || item.type === 'slider' || item.type === 'checkboxGroup' || item.type === 'dateRange') {
    return null
  }

  const key = String(item.key || '').trim()
  const label = String(item.label || '').trim()
  const combined = `${key} ${label}`

  if (!options.allowHighSensitivity && HIGH_SENSITIVITY_RE.test(combined)) return null
  if (TRANSACTION_SPECIFIC_RE.test(combined)) return null

  // 领域扩展语义槽推断器（位于高敏红线与交易项拦截之后，确保零敏感泄露）
  if (Array.isArray(options.slotResolvers)) {
    for (const resolver of options.slotResolvers) {
      const custom = resolver(item)
      if (typeof custom === 'string' && /^[a-z0-9_-]+\.[a-z0-9_.-]+$/i.test(custom.trim())) {
        return custom.trim() as AnySemanticSlotId
      }
    }
  }

  if (SPOUSE_HINT_RE.test(combined)) return null

  const isEmergency = EMERGENCY_HINT_RE.test(combined)
  const isOrg = ORG_HINT_RE.test(combined)

  // 1) 紧急联系人域（先于本人信息判定，防止覆盖本人姓名/手机）
  if (isEmergency) {
    if (item.type === 'phone' || /(phone|mobile|tel|电话|手机)/i.test(combined)) return 'emergency.phone'
    if (/(relation|type|关系)/i.test(combined)) return 'emergency.relation'
    if (/(name|姓名)/i.test(combined)) return 'emergency.name'
  }

  // 2) 单位/企业/机构域（先于居住地址/本人电话判定）
  if (isOrg) {
    if (/(addr|address|loc|area|地址|所在地)/i.test(combined)) return 'org.address'
    if (item.type === 'phone' || /(tel|phone|电话|座机)/i.test(combined)) return 'org.phone'
    if (/(type|nature|性质|类型)/i.test(combined)) return 'org.type'
    if (/(name|title|名称|全称|所在单位|工作单位|所属单位|所属公司|所在公司|当前单位|^company$|^org$|^employer$|_org$|_company$)/i.test(combined)) {
      return 'org.name'
    }
  }

  // 3) 联系方式域
  if (item.type === 'phone' || /(phone|mobile|tel|手机|联系电话)/i.test(combined)) return 'contact.phone'
  if (/(email|e_?mail|邮箱)/i.test(combined)) return 'contact.email'
  if (/(wechat|weixin|wx_?id|微信)/i.test(combined)) return 'contact.wechat'

  // 4) 个人身份与履历域
  if (
    /^(full_?name|user_?name|real_?name|applicant_?name|patient_?name|candidate_?name|member_?name|visitor_?name|name)$/i.test(
      key,
    ) ||
    /^(姓名|真实姓名|您的姓名|申请人姓名|就诊人姓名|应聘人姓名|候选人姓名|参会人姓名)$/.test(label)
  ) {
    return 'person.name'
  }
  if (/(addr|address|residence|居住地址|常住地址|家庭地址|联系地址|收货地址)/i.test(combined)) return 'person.address'
  if (/(^city$|_city$|所在城市|居住城市|城市)/i.test(combined)) return 'person.city'
  if (/(^edu$|education|highest_?edu|学历)/i.test(combined)) return 'person.education'
  if (/(degree|edct|学位)/i.test(combined)) return 'person.degree'
  if (/(marriage|marital|婚姻)/i.test(combined)) return 'person.marriage'
  if (/(house_?status|housing|居住状况|居住情况|住房)/i.test(combined)) return 'person.housing'
  if (/(work_?status|employment|就业状况|工作状态)/i.test(combined)) return 'person.workStatus'
  if (/(work_?start|start_?year|入职年份|工作起始)/i.test(combined)) return 'person.workStartYear'
  if (/(job_?title|position|duty|role|职业|职务|岗位|职位|职称|角色)/i.test(combined)) return 'person.jobTitle'

  return null
}

function normalizeTextForMatch(s: string): string {
  return String(s || '')
    .trim()
    .toLowerCase()
    .replace(/[\s（）()·/_\-—，,。]/g, '')
}

function passesItemRegex(item: FormItem, value: unknown): boolean {
  const rules = (item as any).rules
  if (!Array.isArray(rules) || rules.length === 0) return true
  const str = String(value ?? '').trim()
  for (const r of rules) {
    if (r && r.type === 'regex' && r.regex) {
      try {
        if (!new RegExp(r.regex).test(str)) return false
      } catch {
        // ignore invalid regex
      }
    }
  }
  return true
}

/**
 * 跨表值对齐：即使表 A 用码值 "20"（大学本科）、表 B 用码值 "bachelor"（本科）或纯文本框，
 * 也能在 0ms 内零大模型准确映射为目标表单合法值。
 */
export function resolveProfileValueForItem(
  item: FormItem,
  entry: StoredProfileEntry,
  dictionaryBundle?: DictionaryBundle | null,
  runtimeField?: any,
): { value: unknown; displayValue: string } | null {
  if (!entry || isEmptyFieldValue(entry.value)) return null
  const rawVal = entry.value
  const rawStr = String(rawVal).trim()
  const labelStr = String(entry.displayLabel || '').trim()
  const opts = resolveSliceFieldOptions(item, dictionaryBundle, runtimeField)

  // 1) 目标字段有运行时动态选项 / 静态选项 / 外部字典（select / radioGroup）
  if (opts && opts.length > 0) {
    const exactCode = opts.find((o) => o.code === rawStr)
    if (exactCode) return { value: exactCode.code, displayValue: exactCode.name }

    const candidates = [labelStr, rawStr].filter(Boolean)
    const dictOpts = dictionaryBundle?.dictionaries?.[item.key]?.options
    for (const c of candidates) {
      const nc = normalizeTextForMatch(c)
      if (!nc) continue
      const exactName = opts.find((o) => normalizeTextForMatch(o.name) === nc)
      if (exactName) return { value: exactName.code, displayValue: exactName.name }
      if (Array.isArray(dictOpts)) {
        const aliasHit = dictOpts.find((o) => (o.aliases || []).some((a) => normalizeTextForMatch(a) === nc))
        if (aliasHit) return { value: aliasHit.code, displayValue: aliasHit.name }
      }
    }
    // 语义子串对齐（例如 "大学本科" <-> "本科"，"民营/私营企业" <-> "私营企业"）
    for (const c of candidates) {
      const nc = normalizeTextForMatch(c)
      if (nc.length < 2) continue
      const fuzzy = opts.filter((o) => {
        const no = normalizeTextForMatch(o.name)
        return no.length >= 2 && (no.includes(nc) || nc.includes(no))
      })
      if (fuzzy.length === 1) return { value: fuzzy[0].code, displayValue: fuzzy[0].name }
    }
    return null
  }

  // 3) 数值型字段
  if (item.type === 'number' || item.type === 'stepper') {
    const num = typeof rawVal === 'number' ? rawVal : Number(rawStr)
    if (!Number.isFinite(num)) return null
    const min = typeof (item as any).props?.min === 'number' ? (item as any).props.min : -Infinity
    const max = typeof (item as any).props?.max === 'number' ? (item as any).props.max : Infinity
    if (num < min || num > max) return null
    return { value: num, displayValue: String(num) }
  }

  // 4) 文本 / 手机 / 邮箱 / 地址等自由输入项：若来源是码表项则优先填入可读名称（如 "大学本科" 而非 "20"）
  const preferredText = labelStr && item.type !== 'phone' ? labelStr : rawStr
  if (!preferredText) return null
  if (!passesItemRegex(item, preferredText)) return null
  return { value: preferredText, displayValue: preferredText }
}

export function createMemoryProfileStorage(): ProfileStorageAdapter {
  const map = new Map<string, string>()
  return {
    getItem: (k) => (map.has(k) ? map.get(k)! : null),
    setItem: (k, v) => {
      map.set(k, v)
    },
    removeItem: (k) => {
      map.delete(k)
    },
  }
}

function getDefaultStorage(): ProfileStorageAdapter {
  try {
    const ls = (globalThis as any).localStorage
    if (ls && typeof ls.getItem === 'function' && typeof ls.setItem === 'function') {
      return ls as ProfileStorageAdapter
    }
  } catch {
    // fallback to in-memory storage in restricted environments
  }
  return createMemoryProfileStorage()
}

/**
 * SemanticProfileVault（100% 零 Node 依赖，行业无关）：
 * 跨任意 FormSchema、跨不同字段命名与选项码表的 1ms 本机语义档案预填引擎。
 */
export class SemanticProfileVault {
  private readonly storage: ProfileStorageAdapter
  private readonly storageKey: string
  private readonly allowHighSensitivity: boolean
  private readonly slotResolvers: SemanticSlotResolver[]
  private readonly policyResolver?: FieldPolicyResolver

  constructor(options: SemanticProfileVaultOptions = {}) {
    this.storage = options.storage || getDefaultStorage()
    this.storageKey = options.storageKey || DEFAULT_VAULT_STORAGE_KEY
    this.allowHighSensitivity = Boolean(options.allowHighSensitivity)
    this.slotResolvers = options.slotResolvers ? [...options.slotResolvers] : []
    this.policyResolver = options.policyResolver
  }

  snapshot(): SemanticProfileSnapshot {
    try {
      const raw = this.storage.getItem(this.storageKey)
      if (!raw) return { version: 1, slots: {}, exactKeys: {} }
      const parsed = JSON.parse(raw)
      if (parsed && parsed.version === 1 && typeof parsed.slots === 'object') {
        return {
          version: 1,
          slots: parsed.slots || {},
          exactKeys: parsed.exactKeys || {},
        }
      }
    } catch {
      // ignore corrupted storage
    }
    return { version: 1, slots: {}, exactKeys: {} }
  }

  private save(snap: SemanticProfileSnapshot): void {
    try {
      this.storage.setItem(this.storageKey, JSON.stringify(snap))
    } catch {
      // ignore quota errors
    }
  }

  clear(): void {
    try {
      this.storage.removeItem(this.storageKey)
    } catch {
      // ignore
    }
  }

  /**
   * 从任意已填 FormSchema 捕获可复用的非主权字段值，写入语义槽与精确键。
   */
  captureFromSchema(
    schema: FormSchema,
    values: Record<string, unknown>,
    options: {
      dictionaryLabelMap?: ReadonlyMap<string, string>
      dictionaryBundle?: DictionaryBundle | null
      runtimeFields?: Record<string, any>
      slotResolvers?: SemanticSlotResolver[]
      policyResolver?: FieldPolicyResolver
    } = {},
  ): number {
    const snap = this.snapshot()
    const now = new Date().toISOString()
    let updated = 0
    const combinedSlotResolvers = [...this.slotResolvers, ...(options.slotResolvers || [])]
    const effectivePolicyResolver = options.policyResolver || this.policyResolver

    for (const item of collectSchemaItems(schema)) {
      const val = values[item.key]
      if (isEmptyFieldValue(val)) continue
      const runtimeField = options.runtimeFields?.[item.key]
      const policy = classifyFieldPolicy(item, new Set(), options.dictionaryBundle, {
        runtimeField,
        policyResolver: effectivePolicyResolver,
        schema,
      })
      if (policy === 'forbidden') continue
      if (!passesItemRegex(item, val)) continue

      const slot = inferSemanticSlot(item, {
        allowHighSensitivity: this.allowHighSensitivity,
        slotResolvers: combinedSlotResolvers,
        policyResolver: effectivePolicyResolver,
      })
      const combined = `${item.key} ${item.label || ''}`
      if (!slot && (HIGH_SENSITIVITY_RE.test(combined) || TRANSACTION_SPECIFIC_RE.test(combined))) {
        continue
      }

      let displayLabel = options.dictionaryLabelMap?.get(item.key)
      if (!displayLabel) {
        const opts = resolveSliceFieldOptions(item, options.dictionaryBundle, runtimeField)
        if (opts) {
          const hit = opts.find((o) => o.code === String(val))
          if (hit) displayLabel = hit.name
        }
      }

      const entry: StoredProfileEntry = {
        value: val,
        ...(displayLabel ? { displayLabel } : {}),
        updatedAt: now,
      }

      if (slot) {
        snap.slots[slot] = entry
        snap.exactKeys[item.key] = entry
        updated++
      }
    }

    if (updated > 0) this.save(snap)
    return updated
  }

  /**
   * 预览当前任意 FormSchema 可一键沿用的全部字段（含两趟联动可能解锁的条件子项）。
   */
  previewRecall(
    schema: FormSchema,
    runtimeFields: Record<string, any>,
    options: {
      dictionaryBundle?: DictionaryBundle | null
      slotResolvers?: SemanticSlotResolver[]
      policyResolver?: FieldPolicyResolver
    } = {},
  ): RecallPreviewItem[] {
    const snap = this.snapshot()
    const items: RecallPreviewItem[] = []
    const combinedSlotResolvers = [...this.slotResolvers, ...(options.slotResolvers || [])]
    const effectivePolicyResolver = options.policyResolver || this.policyResolver

    for (const item of collectSchemaItems(schema)) {
      const f = runtimeFields[item.key]
      const policy = classifyFieldPolicy(item, new Set(), options.dictionaryBundle, {
        runtimeField: f,
        policyResolver: effectivePolicyResolver,
        schema,
      })
      if (policy === 'forbidden') continue
      if (f?.disabled || (item as any).readonly) continue
      const curVal = f ? f.value : undefined
      if (!isEmptyFieldValue(curVal)) continue

      const slot = inferSemanticSlot(item, {
        allowHighSensitivity: this.allowHighSensitivity,
        slotResolvers: combinedSlotResolvers,
        policyResolver: effectivePolicyResolver,
      })
      let matchedEntry: StoredProfileEntry | undefined
      let matchedBy: 'semantic' | 'exact_key' = 'semantic'

      if (slot && snap.slots[slot]) {
        matchedEntry = snap.slots[slot]
        matchedBy = 'semantic'
      } else if (slot && snap.exactKeys[item.key]) {
        matchedEntry = snap.exactKeys[item.key]
        matchedBy = 'exact_key'
      }
      if (!matchedEntry) continue

      const resolved = resolveProfileValueForItem(item, matchedEntry, options.dictionaryBundle, f)
      if (!resolved) continue

      items.push({
        key: item.key,
        label: item.label || item.key,
        value: resolved.value,
        displayValue: resolved.displayValue,
        slot,
        matchedBy,
        currentlyVisible: f ? f.visible !== false : item.visible !== false,
      })
    }

    return items
  }

  /**
   * 直接对真实 FormCore 执行两趟安全沿用（1ms）：
   * 第一趟写当前可见字段（触发 BFS 联动）；第二趟仅写被第一趟点亮的联动子项，严禁误写不满足条件的隐藏项。
   */
  applyRecallToCore(
    schema: FormSchema,
    core: FormCoreLike,
    options: {
      dictionaryBundle?: DictionaryBundle | null
      slotResolvers?: SemanticSlotResolver[]
      policyResolver?: FieldPolicyResolver
      onAppliedKey?: (key: string, value: unknown) => void
    } = {},
  ): { applied: RecallPreviewItem[]; skippedHiddenCount: number } {
    const candidates = this.previewRecall(schema, core.fields, options)
    const applied: RecallPreviewItem[] = []
    const appliedSet = new Set<string>()

    for (let pass = 0; pass < 2; pass++) {
      let progressed = false
      for (const c of candidates) {
        if (appliedSet.has(c.key)) continue
        const f = core.fields[c.key]
        if (!f || f.visible === false || f.disabled) continue
        core.setControlData(c.key, c.value)
        options.onAppliedKey?.(c.key, c.value)
        appliedSet.add(c.key)
        applied.push({ ...c, currentlyVisible: true })
        progressed = true
      }
      if (!progressed) break
    }

    return {
      applied,
      skippedHiddenCount: candidates.length - applied.length,
    }
  }
}
