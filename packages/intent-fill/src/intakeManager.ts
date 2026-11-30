import crypto from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import type { FormSchema } from '@agentprismform/core'
import { createOllamaIntentAdapter } from './adapters'
import { buildFillPlan } from './planner'
import { IntentFillSession } from './session'
import { buildActiveContextSlice, collectSchemaItems, isEmptyFieldValue } from './slicer'
import type {
  AppliedFieldItem,
  DictionaryBundle,
  DictionaryFieldState,
  FieldProposalItem,
  FillLocale,
  FillMode,
  FillPlan,
  FormCoreLike,
  IntentModelAdapter,
  ReadinessReport,
  RejectedFieldItem,
} from './types'

function resolveFormCoreCtor(): new (schema: any, storage: any) => FormCoreLike & { init: (v: any) => Promise<void> } {
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const mod = require('@agentprismform/core')
    if (mod && mod.FormCore) return mod.FormCore
  } catch {
    // fallback for direct monorepo Node execution without workspace symlink
  }
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const mod = require(path.resolve(__dirname, '../../core/dist/index.js'))
  return mod.FormCore
}

export interface PersistedIntakeSession {
  version: 1
  sessionId: string
  status: 'collecting' | 'ready_for_signoff' | 'finalized'
  createdAt: string
  updatedAt: string
  locale: FillLocale
  mode: FillMode
  reviewCritical: boolean
  protectOverwrite: boolean
  schema: FormSchema
  values: Record<string, unknown>
  touchedKeys: string[]
  pendingProposals: FieldProposalItem[]
  dictionaryBundle?: DictionaryBundle | null
  dictionaryRawMentions: Record<string, string>
  dictionaryChoices: Record<string, string>
  revision: number
  finalSubmission?: {
    submissionId: string
    submittedAt: string
    storageKey: string
    schemaVersion: string
    data: Record<string, unknown>
  } | null
}

export interface IntakeStartInput {
  schema?: FormSchema
  schemaPath?: string
  locale?: FillLocale
  mode?: FillMode
  reviewCritical?: boolean
  protectOverwrite?: boolean
  dictionaryBundle?: DictionaryBundle
  dataDir?: string
  sessionId?: string
}

export interface IntakeTurnInput {
  sessionId: string
  /** 方式 A：宿主 Agent 已理解用户对话，直接提交结构化稀疏补丁（0ms，零额外模型调用） */
  patch?: Record<string, unknown>
  /** 方式 A 附带的大词表原话暂存 */
  mentions?: Record<string, string>
  /** 方式 B：直接传入用户原话，经 1ms 快通道或本地 Ollama SLM 隐私抽槽 */
  text?: string
  /** 方式 C：直接传入图片（Base64 或 data:image/... URL）或本地图片路径，走本地多模态视觉模型直出填槽 */
  imageBase64?: string
  imagePath?: string
  imageMimeType?: string
  useLocalSlm?: boolean
  ollamaUrl?: string
  model?: string
  visionModel?: string
  adapter?: IntentModelAdapter
  dataDir?: string
}

export interface IntakeConfirmInput {
  sessionId: string
  confirmKeys?: string[]
  rejectKeys?: string[]
  dictionaryBundle?: DictionaryBundle
  chooseCandidate?: { key: string; candidateId: string; token: string }
  dataDir?: string
}

export interface IntakeFinalizeInput {
  sessionId: string
  /** 仅用于接收明确由人类本人完成的协议勾选/签名等主权字段值 */
  manualValues?: Record<string, unknown>
  dataDir?: string
}

function resolveSessionsDir(dataDir?: string): string {
  const base = path.resolve(
    dataDir || process.env.FORM_SCHEMA_AGENT_DATA_DIR || path.join(os.homedir(), '.form-schema-agent'),
  )
  const dir = path.join(base, 'intake-sessions')
  fs.mkdirSync(dir, { recursive: true })
  return dir
}

function sessionFilePath(sessionId: string, dataDir?: string): string {
  const safeId = String(sessionId || '').replace(/[^a-zA-Z0-9_-]/g, '')
  if (!safeId) throw Object.assign(new Error('无效的 intake sessionId'), { code: 'INVALID_ARGUMENT' })
  return path.join(resolveSessionsDir(dataDir), `${safeId}.json`)
}

function writeJsonAtomic(filePath: string, payload: unknown): void {
  const tmp = `${filePath}.${process.pid}.${Date.now()}.tmp`
  fs.writeFileSync(tmp, JSON.stringify(payload, null, 2) + '\n', 'utf8')
  fs.renameSync(tmp, filePath)
}

function loadSchemaInput(input: { schema?: FormSchema; schemaPath?: string }): FormSchema {
  if (input.schema && typeof input.schema === 'object' && Array.isArray((input.schema as any).groups)) {
    return JSON.parse(JSON.stringify(input.schema))
  }
  if (input.schemaPath) {
    const abs = path.resolve(input.schemaPath)
    if (!fs.existsSync(abs)) {
      throw Object.assign(new Error(`FormSchema 文件不存在：${abs}`), { code: 'NOT_FOUND' })
    }
    const raw = JSON.parse(fs.readFileSync(abs, 'utf8'))
    const unwrapped = raw && raw.schema && Array.isArray(raw.schema.groups) ? raw.schema : raw
    if (!unwrapped || !Array.isArray(unwrapped.groups)) {
      throw Object.assign(new Error('文件不是合法的 FormSchema（缺少 groups 数组）'), { code: 'INVALID_ARGUMENT' })
    }
    return unwrapped
  }
  throw Object.assign(new Error('必须提供 schema 或 schemaPath'), { code: 'INVALID_ARGUMENT' })
}

async function hydrateRuntime(
  record: PersistedIntakeSession,
  adapter: IntentModelAdapter,
): Promise<{ core: FormCoreLike; session: IntentFillSession }> {
  const FormCoreCtor = resolveFormCoreCtor()
  const mem = new Map<string, any>()
  const core = new FormCoreCtor(JSON.parse(JSON.stringify(record.schema)), {
    get: (k: string) => mem.get(k),
    set: (k: string, v: any) => mem.set(k, v),
    remove: (k: string) => mem.delete(k),
  })
  await core.init({})

  // 按两趟回放已保存值（先设触发字段再设联动展开字段）
  const entries = Object.entries(record.values || {})
  for (let pass = 0; pass < 2; pass++) {
    for (const [k, v] of entries) {
      if (core.fields[k] && (pass === 0 || core.fields[k].visible !== false)) {
        try {
          core.setControlData(k, v)
        } catch {
          // ignore
        }
      }
    }
  }

  const session = new IntentFillSession({
    schema: record.schema,
    core,
    adapter,
    mode: record.mode,
    locale: record.locale,
    reviewCritical: record.reviewCritical,
    protectOverwrite: record.protectOverwrite,
  })
  session.revision = record.revision

  // 恢复 touchedKeys、pendingProposals 与字典态
  for (const k of record.touchedKeys || []) {
    ;(session as any).touchedKeys.add(k)
  }
  for (const prop of record.pendingProposals || []) {
    ;(session as any).pendingMap.set(prop.key, prop)
  }
  if (record.dictionaryBundle) {
    session.dictionaries.load(record.dictionaryBundle)
  }
  for (const [k, raw] of Object.entries(record.dictionaryRawMentions || {})) {
    if (raw) {
      const st = session.dictionaries.capture(k, raw)
      const choice = record.dictionaryChoices?.[k]
      if (choice) {
        try {
          session.dictionaries.choose(k, choice, st.token)
        } catch {
          // ignore stale choice
        }
      }
    }
  }

  return { core, session }
}

function buildAgentQuestion(plan: FillPlan, readiness: ReadinessReport, locale: FillLocale): string {
  const isEn = locale === 'en-US'
  if (readiness.pendingConfirmations.length > 0) {
    const list = readiness.pendingConfirmations
      .map((p) => `${p.label}（${p.displayValue}）`)
      .join(isEn ? ', ' : '、')
    return isEn
      ? `Please confirm these extracted details with the user: ${list}.`
      : `请向用户确认以下信息无误：${list}。`
  }
  if (readiness.invalidFields.length > 0) {
    const f = readiness.invalidFields[0]
    return isEn ? `Ask the user to correct "${f.label}": ${f.reason}` : `请向用户核对「${f.label}」：${f.reason}`
  }
  if (readiness.missingRequired.length === 0 && readiness.manualOnlyPending.length > 0) {
    const names = readiness.manualOnlyPending.map((m) => m.label).join(isEn ? ', ' : '、')
    return isEn
      ? `All conversational fields are complete. Hand off to user for sovereign sign-off: ${names}.`
      : `所有对话字段已收齐！请将确认卡片交给用户本人完成：${names}。`
  }
  if (readiness.complete) {
    return isEn
      ? 'All required information is complete and validated. Ready to call intake_finalize.'
      : '所有必填信息已收集并校验通过，可调用 intake_finalize 生成最终提交载荷。'
  }
  return plan.activeBeat.guidance
}

function snapshotRecordFromRuntime(
  prev: PersistedIntakeSession,
  core: FormCoreLike,
  session: IntentFillSession,
  extra?: Partial<PersistedIntakeSession>,
): PersistedIntakeSession {
  const values: Record<string, unknown> = {}
  for (const item of collectSchemaItems(prev.schema)) {
    const f = core.fields[item.key]
    if (f && !isEmptyFieldValue(f.value)) {
      values[item.key] = f.value
    }
  }
  const dictMentions: Record<string, string> = {}
  const dictChoices: Record<string, string> = {}
  for (const st of session.dictionaries.allStates()) {
    if (st.raw) dictMentions[st.key] = st.raw
    if (st.status === 'resolved' && st.candidates.length > 1 && st.code) {
      const hit = st.candidates.find((c) => c.code === st.code)
      if (hit) dictChoices[st.key] = hit.id
    }
  }

  const readiness = session.inspectReadiness()
  const nextStatus: PersistedIntakeSession['status'] =
    extra?.status ||
    (prev.status === 'finalized'
      ? 'finalized'
      : readiness.missingRequired.length === 0 && readiness.pendingConfirmations.length === 0 && readiness.invalidFields.length === 0
        ? 'ready_for_signoff'
        : 'collecting')

  return {
    ...prev,
    ...extra,
    status: nextStatus,
    updatedAt: new Date().toISOString(),
    revision: session.revision,
    values,
    touchedKeys: [...((session as any).touchedKeys as Set<string>)],
    pendingProposals: session.getPendingProposals(),
    dictionaryRawMentions: dictMentions,
    dictionaryChoices: dictChoices,
  }
}

const NOOP_ADAPTER: IntentModelAdapter = {
  name: 'agent-direct',
  async extract() {
    return { patch: {}, mentions: {}, elapsedMs: 0, model: 'agent-direct' }
  },
}

function loadPersistedRecord(sessionId: string, dataDir?: string): PersistedIntakeSession {
  const fp = sessionFilePath(sessionId, dataDir)
  if (!fs.existsSync(fp)) {
    throw Object.assign(new Error(`未找到 Intake 会话：${sessionId}`), { code: 'NOT_FOUND' })
  }
  return JSON.parse(fs.readFileSync(fp, 'utf8'))
}

/**
 * 1) form_intake_start — 初始化一个面向 Agent 的确定性实时信息收集会话。
 */
export async function intakeStart(input: IntakeStartInput) {
  const schema = loadSchemaInput(input)
  const locale: FillLocale = input.locale === 'en-US' ? 'en-US' : 'zh-CN'
  const mode: FillMode = input.mode || 'smart'
  const sessionId = input.sessionId
    ? String(input.sessionId).replace(/[^a-zA-Z0-9_-]/g, '')
    : `intk_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`

  const initialRecord: PersistedIntakeSession = {
    version: 1,
    sessionId,
    status: 'collecting',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    locale,
    mode,
    reviewCritical: input.reviewCritical !== false,
    protectOverwrite: input.protectOverwrite !== false,
    schema,
    values: {},
    touchedKeys: [],
    pendingProposals: [],
    dictionaryBundle: input.dictionaryBundle || null,
    dictionaryRawMentions: {},
    dictionaryChoices: {},
    revision: 0,
    finalSubmission: null,
  }

  const { core, session } = await hydrateRuntime(initialRecord, NOOP_ADAPTER)
  const saved = snapshotRecordFromRuntime(initialRecord, core, session)
  writeJsonAtomic(sessionFilePath(sessionId, input.dataDir), saved)

  const plan = session.getFillPlan()
  const readiness = session.inspectReadiness()
  const slice = session.getActiveSlice()

  return {
    status: 'started',
    sessionId,
    sessionStatus: saved.status,
    schemaTitle: schema.title || '',
    locale,
    archetype: plan.archetype,
    revision: saved.revision,
    activeContextSlice: slice,
    plan,
    readiness,
    nextQuestionForUser: buildAgentQuestion(plan, readiness, locale),
    handoffRecommended:
      readiness.missingRequired.length === 0 &&
      readiness.pendingConfirmations.length === 0 &&
      readiness.manualOnlyPending.length > 0,
  }
}

/**
 * 2) form_intake_turn — 提交一轮采集内容（支持 Agent 直接给 patch/mentions，也支持传原话 text 走 1ms 快通道或本地 SLM）。
 */
export async function intakeSubmitTurn(input: IntakeTurnInput) {
  const record = loadPersistedRecord(input.sessionId, input.dataDir)
  if (record.status === 'finalized') {
    throw Object.assign(new Error('该 Intake 会话已完成最终提交，不可继续修改。'), { code: 'INVALID_STATE' })
  }

  const hasDirectPatch = Boolean(
    (input.patch && Object.keys(input.patch).length > 0) ||
      (input.mentions && Object.keys(input.mentions).length > 0),
  )
  const hasText = typeof input.text === 'string' && input.text.trim().length > 0
  let resolvedImageBase64 = typeof input.imageBase64 === 'string' ? input.imageBase64.trim() : ''
  let resolvedMimeType = input.imageMimeType
  if (!resolvedImageBase64 && input.imagePath) {
    const absImg = path.resolve(input.imagePath)
    if (!fs.existsSync(absImg)) {
      throw Object.assign(new Error(`图片文件不存在：${absImg}`), { code: 'NOT_FOUND' })
    }
    resolvedImageBase64 = fs.readFileSync(absImg).toString('base64')
    if (!resolvedMimeType) {
      const ext = path.extname(absImg).toLowerCase()
      resolvedMimeType = ext === '.jpg' || ext === '.jpeg' ? 'image/jpeg' : ext === '.webp' ? 'image/webp' : 'image/png'
    }
  }
  const hasImage = Boolean(resolvedImageBase64)

  if (!hasDirectPatch && !hasText && !hasImage) {
    throw Object.assign(new Error('请提供 patch/mentions（Agent 结构化填槽）、text（用户原话）或 imageBase64/imagePath（名片或截图）之一。'), {
      code: 'INVALID_ARGUMENT',
    })
  }

  let adapter: IntentModelAdapter = input.adapter || NOOP_ADAPTER
  let turnText = hasText ? String(input.text).trim() : '[agent-patch]'
  let enableFastPath = true

  if (hasDirectPatch) {
    enableFastPath = false
    adapter = {
      name: 'agent-direct-patch',
      async extract() {
        return {
          patch: input.patch || {},
          mentions: input.mentions || {},
          elapsedMs: 0,
          model: 'agent-direct-patch',
        }
      },
    }
  } else if (input.useLocalSlm !== false && !input.adapter) {
    adapter = createOllamaIntentAdapter({
      baseUrl: input.ollamaUrl || process.env.OLLAMA_URL || 'http://127.0.0.1:11434',
      model: input.model || process.env.INTENT_FILL_MODEL || 'qwen3.5:4b-q4_K_M',
      visionModel: input.visionModel || process.env.INTENT_FILL_VISION_MODEL || input.model || process.env.INTENT_FILL_MODEL || 'qwen3.5:4b-q4_K_M',
      think: false,
    })
  }

  const { core, session } = await hydrateRuntime(record, adapter)
  ;(session as any).enableFastPath = enableFastPath

  const turn =
    !hasDirectPatch && hasImage
      ? await session.extractFromImage(resolvedImageBase64, {
          mimeType: resolvedMimeType,
          hintText: hasText ? String(input.text).trim() : undefined,
        })
      : await session.extractFromText(turnText)
  const saved = snapshotRecordFromRuntime(record, core, session)
  writeJsonAtomic(sessionFilePath(record.sessionId, input.dataDir), saved)

  const plan = turn.plan
  const readiness = turn.readiness
  const handoffRecommended =
    readiness.missingRequired.length === 0 &&
    readiness.pendingConfirmations.length === 0 &&
    readiness.invalidFields.length === 0 &&
    readiness.manualOnlyPending.length > 0

  return {
    status: turn.status,
    sessionId: record.sessionId,
    sessionStatus: saved.status,
    revision: saved.revision,
    route: hasDirectPatch ? 'agent-patch' : turn.route,
    applied: turn.applied as AppliedFieldItem[],
    pendingConfirm: turn.pendingConfirm as FieldProposalItem[],
    mentions: turn.mentions as DictionaryFieldState[],
    rejected: turn.rejected as RejectedFieldItem[],
    readiness,
    plan,
    activeContextSlice: session.getActiveSlice(),
    nextQuestionForUser: buildAgentQuestion(plan, readiness, record.locale),
    handoffRecommended,
    metadata: turn.metadata,
  }
}

/**
 * 3) form_intake_confirm — 确认/丢弃高危或覆写待确认项，或加载版本化字典并选定多候选条目。
 */
export async function intakeConfirm(input: IntakeConfirmInput) {
  const record = loadPersistedRecord(input.sessionId, input.dataDir)
  if (record.status === 'finalized') {
    throw Object.assign(new Error('该 Intake 会话已完成最终提交。'), { code: 'INVALID_STATE' })
  }
  const { core, session } = await hydrateRuntime(record, NOOP_ADAPTER)

  let nextDictBundle = record.dictionaryBundle
  let resolvedDictionaries: DictionaryFieldState[] = []
  if (input.dictionaryBundle) {
    nextDictBundle = input.dictionaryBundle
    resolvedDictionaries = session.loadDictionaries(input.dictionaryBundle)
  }
  if (input.chooseCandidate) {
    const chosen = session.chooseDictionaryCandidate(
      input.chooseCandidate.key,
      input.chooseCandidate.candidateId,
      input.chooseCandidate.token,
    )
    resolvedDictionaries.push(chosen)
  }
  if (Array.isArray(input.rejectKeys) && input.rejectKeys.length > 0) {
    session.rejectPending(input.rejectKeys)
  }
  const confirmed =
    input.confirmKeys === undefined || input.confirmKeys.length > 0
      ? session.confirmPending(input.confirmKeys)
      : []

  const saved = snapshotRecordFromRuntime(record, core, session, { dictionaryBundle: nextDictBundle })
  writeJsonAtomic(sessionFilePath(record.sessionId, input.dataDir), saved)

  const plan = session.getFillPlan()
  const readiness = session.inspectReadiness()
  const handoffRecommended =
    readiness.missingRequired.length === 0 &&
    readiness.pendingConfirmations.length === 0 &&
    readiness.invalidFields.length === 0 &&
    readiness.manualOnlyPending.length > 0

  return {
    status: 'confirmed',
    sessionId: record.sessionId,
    sessionStatus: saved.status,
    revision: saved.revision,
    confirmed,
    resolvedDictionaries,
    pendingConfirm: session.getPendingProposals(),
    readiness,
    plan,
    nextQuestionForUser: buildAgentQuestion(plan, readiness, record.locale),
    handoffRecommended,
  }
}

/**
 * 4) form_intake_status — 只读查看当前采集进度、已收集脱敏摘要、待确认项与下一步缺口。
 */
export async function intakeStatus(input: { sessionId: string; maskPii?: boolean; dataDir?: string }) {
  const record = loadPersistedRecord(input.sessionId, input.dataDir)
  const { session } = await hydrateRuntime(record, NOOP_ADAPTER)
  const plan = session.getFillPlan()
  const readiness = session.inspectReadiness()
  const mask = input.maskPii !== false

  const collectedSummary = plan.crystallizedFields.map((f) => ({
    key: f.key,
    label: f.label,
    value: mask && f.isPii ? f.maskedDisplayValue : f.displayValue,
    isPii: f.isPii,
  }))

  return {
    status: record.status,
    sessionId: record.sessionId,
    schemaTitle: record.schema.title || '',
    revision: record.revision,
    collectedSummary,
    pendingConfirm: session.getPendingProposals(),
    dictionaries: session.dictionaries.allStates(),
    readiness,
    plan,
    activeContextSlice: buildActiveContextSlice(record.schema, session.core.fields, { locale: record.locale }),
    nextQuestionForUser: buildAgentQuestion(plan, readiness, record.locale),
    finalSubmission: record.finalSubmission || null,
  }
}

/**
 * 5) form_intake_finalize — 终局确定性门禁校验，全部通过后封箱产出标准 SubmissionEnvelope。
 */
export async function intakeFinalize(input: IntakeFinalizeInput) {
  const record = loadPersistedRecord(input.sessionId, input.dataDir)
  const { core, session } = await hydrateRuntime(record, NOOP_ADAPTER)

  if (input.manualValues && typeof input.manualValues === 'object') {
    for (const [k, v] of Object.entries(input.manualValues)) {
      if (core.fields[k]) {
        session.manualEdit(k, v)
      }
    }
  }

  const readiness = session.inspectReadiness()
  const coreOk = core.validateAll()
  if (!readiness.complete || !coreOk) {
    const savedPartial = snapshotRecordFromRuntime(record, core, session)
    writeJsonAtomic(sessionFilePath(record.sessionId, input.dataDir), savedPartial)
    return {
      status: 'blocked',
      sessionId: record.sessionId,
      sessionStatus: savedPartial.status,
      reason: readiness.nextPrompt,
      readiness,
      nextQuestionForUser: buildAgentQuestion(session.getFillPlan(), readiness, record.locale),
    }
  }

  const data = core.collectFormData({ skipVerify: true })
  const submissionId = `sub_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`
  const finalSubmission = {
    submissionId,
    submittedAt: new Date().toISOString(),
    storageKey: (record.schema as any).storageKey || '',
    schemaVersion: record.schema.version || '1.0.0',
    data,
  }

  const saved = snapshotRecordFromRuntime(record, core, session, {
    status: 'finalized',
    finalSubmission,
  })
  writeJsonAtomic(sessionFilePath(record.sessionId, input.dataDir), saved)

  const plan = session.getFillPlan()
  return {
    status: 'finalized',
    sessionId: record.sessionId,
    sessionStatus: 'finalized',
    submission: finalSubmission,
    readableSummary: plan.crystallizedFields.map((f) => ({
      key: f.key,
      label: f.label,
      displayValue: f.isPii ? f.maskedDisplayValue : f.displayValue,
    })),
  }
}

export function loadIntakeRecordRaw(sessionId: string, dataDir?: string): PersistedIntakeSession {
  return loadPersistedRecord(sessionId, dataDir)
}

export function saveIntakeRecordRaw(record: PersistedIntakeSession, dataDir?: string): void {
  writeJsonAtomic(sessionFilePath(record.sessionId, dataDir), record)
}
