import type { FormSchema } from '@agentprismform/core'
import type { StandardJsonSchema } from '../jsonSchemaAdapter'
import {
  createHostProfileVaultProvider,
  type HostProfileInput,
  type IntakeProviderRegistry,
  type ProfileVaultProvider,
} from '../providers'
import type { IntentModelAdapter } from '../types'
import { buildFocusDeckPlan, type FocusDeckPlan } from './focusDeck'
import { resolveInteractionConfig, type IntakeInteractionConfig, type ResolvedInteractionConfig } from './interaction'
import { createLocalCognitiveTransport } from './localTransport'
import { matchVaultToState, resolveVaultSnapshot, saveStateToVaultProvider, type VaultMatchPlan } from './localVault'
import { buildLivingProseDocument, findNextUnfilledSlot, type LivingProseDocument } from './proseComposer'
import type { SceneProjectionMeta } from './stateProjection'
import type { IntakeViewId } from './surfaceCatalog'
import type { CognitiveIntakeTransport, CognitiveWorkbenchState } from './transport'

/**
 * 框架无关无头控制器（Headless Intake Controller · 零 DOM / 零 node:* 依赖）：
 * React / Vue / TDesign / Ant Design / Tailwind / 微信小程序开发者可直接调用 `createIntakeController()`，
 * 100% 自绘 UI 与皮肤，同时完整复用底层认知状态机、聚焦分章、言笺成文、连填跳转、资料授权差量计算与 5 大 SPI。
 */

export interface IntakeControllerOptions {
  /** 标准传输层（HTTP 或 Local）；若未传且提供了 schema，则自动创建零后端本地传输层 */
  transport?: CognitiveIntakeTransport
  /** 快捷传入任意 FormSchema 或标准 JSON Schema（无需后端服务即可直接运行完整认知引擎） */
  schema?: FormSchema | StandardJsonSchema
  sceneMeta?: Partial<SceneProjectionMeta>
  /** 外部能力 SPI 注册表（OCR / 地址 / 企业 / 语音 / 资料袋） */
  providers?: IntakeProviderRegistry
  /** 可选提取模型适配器 */
  extractionAdapter?: IntentModelAdapter
  /** 宿主登录态资料快捷注入 */
  hostProfile?: HostProfileInput
  /** 自定义资料授权提供方 */
  vaultProvider?: ProfileVaultProvider
  /** 初始场景 ID */
  initialSceneId?: string
  /** 交互策略配置 */
  interaction?: IntakeInteractionConfig
  /** 最终提交完成回调（写入业务系统 / DataHub / Webhook） */
  onComplete?: (finalized: NonNullable<CognitiveWorkbenchState['finalized']>, state: CognitiveWorkbenchState) => void | Promise<void>
}

export interface IntakeControllerSnapshot {
  ready: boolean
  busyLabel: string
  error: string | null
  state: CognitiveWorkbenchState | null
  focusPlan: FocusDeckPlan | null
  proseDoc: LivingProseDocument | null
  vaultPlan: VaultMatchPlan | null
  activeView: IntakeViewId
  selectedChapterId: string | null
  activeTrayKey: string | null
  interaction: ResolvedInteractionConfig
  vaultSelection: Record<string, boolean>
  progressStage: 'idle' | 'wave0' | 'llm_field' | 'wave1' | 'wave2'
  lastStreamFieldKey: string | null
  waveTimings: {
    wave0Ms: number | null
    wave1Ms: number | null
    wave2Ms: number | null
    streamedFields: number
  }
}

export interface IntakeController {
  getSnapshot(): IntakeControllerSnapshot
  subscribe(listener: (snapshot: IntakeControllerSnapshot) => void): () => void
  actions: {
    start(sceneId?: string): Promise<CognitiveWorkbenchState>
    editField(key: string, value: unknown, opts?: { autoAdvanceTray?: boolean }): Promise<CognitiveWorkbenchState | null>
    ingestText(text: string, summary?: string): Promise<CognitiveWorkbenchState | null>
    ingestImage(args: { imageBase64: string; fileName?: string; mimeType?: string; summary?: string }): Promise<CognitiveWorkbenchState | null>
    confirmHypotheses(keys?: string[]): Promise<CognitiveWorkbenchState | null>
    rejectHypotheses(keys: string[]): Promise<CognitiveWorkbenchState | null>
    resolveConflict(key: string, value: unknown): Promise<CognitiveWorkbenchState | null>
    toggleVaultKey(fieldKey: string, selected?: boolean): void
    applyVaultConsent(): Promise<number>
    saveToVault(): number
    createHandoff(args: { allowedKeys: string[]; assigneeHint?: string; note?: string }): Promise<{ grantId: string; handoffPath: string } | null>
    finalize(confirmPendingHypotheses?: boolean): Promise<CognitiveWorkbenchState | null>
    setView(view: IntakeViewId): void
    selectChapter(chapterId: string | null): void
    openTray(fieldKey: string): void
    closeTray(): void
    setInteraction(next: IntakeInteractionConfig): void
    restart(): Promise<CognitiveWorkbenchState>
  }
  destroy(): void
}

export function createIntakeController(options: IntakeControllerOptions): IntakeController {
  const effectiveTransport =
    options.transport ||
    (options.schema
      ? createLocalCognitiveTransport({
          schema: options.schema,
          meta: options.sceneMeta,
          providers: options.providers,
          extractionAdapter: options.extractionAdapter,
        })
      : null)

  if (!effectiveTransport) {
    throw new Error('createIntakeController requires either `transport` or `schema`.')
  }

  const effectiveVaultProvider: ProfileVaultProvider | null =
    options.vaultProvider ||
    options.providers?.vault ||
    (options.hostProfile ? createHostProfileVaultProvider(options.hostProfile) : null)

  let policy = resolveInteractionConfig(options.interaction)
  let state: CognitiveWorkbenchState | null = null
  let busyLabel = ''
  let error: string | null = null
  let activeView: IntakeViewId = policy.defaultView
  let selectedChapterId: string | null = null
  let activeTrayKey: string | null = null
  let lastUtterance = ''
  let recentTouchedKeys = new Set<string>()
  let vaultSelection = new Map<string, boolean>()
  let lastNotifiedSubmittedAt: string | null = null
  let destroyed = false
  let progressStage: IntakeControllerSnapshot['progressStage'] = 'idle'
  let lastStreamFieldKey: string | null = null
  let waveTimings: IntakeControllerSnapshot['waveTimings'] = {
    wave0Ms: null,
    wave1Ms: null,
    wave2Ms: null,
    streamedFields: 0,
  }
  const listeners = new Set<(snap: IntakeControllerSnapshot) => void>()

  function computeSnapshot(): IntakeControllerSnapshot {
    const focusPlan = state
      ? buildFocusDeckPlan(state, { selectedChapterId, recentTouchedKeys, lastUtterance })
      : null
    const proseDoc = state
      ? buildLivingProseDocument(state, {
          selectedKey: activeTrayKey,
          recentTouchedKeys,
          customTemplates: policy.proseTemplates,
        })
      : null
    const vaultSnap = policy.capabilities.vault ? resolveVaultSnapshot(effectiveVaultProvider, { allowDemoSeed: false }) : null
    const vaultPlan = state && vaultSnap ? matchVaultToState(state, vaultSnap, vaultSelection.size > 0 ? vaultSelection : undefined) : null

    const selObj: Record<string, boolean> = {}
    if (vaultPlan) {
      for (const m of vaultPlan.matched) selObj[m.fieldKey] = m.selected
    }

    return {
      ready: Boolean(state),
      busyLabel,
      error,
      state,
      focusPlan,
      proseDoc,
      vaultPlan,
      activeView,
      selectedChapterId,
      activeTrayKey,
      interaction: policy,
      vaultSelection: selObj,
      progressStage,
      lastStreamFieldKey,
      waveTimings: { ...waveTimings },
    }
  }

  function emit() {
    if (destroyed) return
    const snap = computeSnapshot()
    for (const fn of [...listeners]) {
      try {
        fn(snap)
      } catch {
        // 隔离单个订阅者错误，避免中断其他视图
      }
    }
  }

  function isStateReadyForSignoff(st: CognitiveWorkbenchState | null): boolean {
    if (!st) return false
    const d = st.directive
    if (d.mode === 'sovereign_signoff') return true
    return (
      d.missingExceptions.length === 0 &&
      d.pendingHypotheses.length === 0 &&
      d.conflicts.length === 0 &&
      d.validationErrors.length === 0 &&
      (d.verifiedClaims.length > 0 || st.dossierFields.length > 0)
    )
  }

  async function syncAutoTransition(wasReady = false) {
    if (!state) return
    const nowReady = isStateReadyForSignoff(state)
    if (policy.autoProseOnReady && activeView === 'flow' && !wasReady && nowReady) {
      activeView = 'prose'
    }
    if (state.finalized && state.finalized.submittedAt !== lastNotifiedSubmittedAt) {
      lastNotifiedSubmittedAt = state.finalized.submittedAt
      if (options.onComplete) {
        await options.onComplete(state.finalized, state)
      }
    }
  }

  async function runBusy<T>(label: string, fn: () => Promise<T>): Promise<T> {
    busyLabel = label
    error = null
    emit()
    try {
      return await fn()
    } catch (e: any) {
      error = e?.message || '操作失败，请重试'
      throw e
    } finally {
      busyLabel = ''
      emit()
    }
  }

  const actions: IntakeController['actions'] = {
    async start(sceneId?: string) {
      return runBusy('正在载入表单…', async () => {
        selectedChapterId = null
        activeTrayKey = null
        recentTouchedKeys = new Set()
        lastUtterance = ''
        vaultSelection = new Map()
        lastNotifiedSubmittedAt = null
        activeView = policy.defaultView
        state = await effectiveTransport.start(sceneId || options.initialSceneId)
        return state
      })
    },

    async editField(key: string, value: unknown, opts = {}) {
      if (!state) return null
      const wasReady = isStateReadyForSignoff(state)
      return runBusy('正在更新…', async () => {
        state = await effectiveTransport.edit(state!.sessionId, key, value)
        recentTouchedKeys = new Set([key])
        if (opts.autoAdvanceTray && policy.continuousTrayAdvance && activeTrayKey === key) {
          const doc = buildLivingProseDocument(state, { customTemplates: policy.proseTemplates })
          const next = findNextUnfilledSlot(doc, state, key)
          activeTrayKey = next ? next.key : null
        }
        await syncAutoTransition(wasReady)
        return state
      })
    },

    async ingestText(text: string, summary = '口述/文本') {
      if (!state || !text.trim()) return state
      const wasReady = isStateReadyForSignoff(state)
      lastUtterance = text.trim()
      progressStage = 'wave0'
      lastStreamFieldKey = null
      waveTimings = { wave0Ms: null, wave1Ms: null, wave2Ms: null, streamedFields: 0 }
      return runBusy('正在整理信息…', async () => {
        if (effectiveTransport.ingestStream) {
          const finalState = await effectiveTransport.ingestStream(
            {
              sessionId: state!.sessionId,
              kind: 'utterance',
              text: text.trim(),
              summary,
            },
            (frame) => {
              if (frame.state) state = frame.state
              if (frame.stage === 'wave0') {
                progressStage = 'wave0'
                waveTimings.wave0Ms = frame.elapsedMs ?? 0
              } else if (frame.stage === 'llm_field') {
                progressStage = 'llm_field'
                lastStreamFieldKey = frame.fieldKey || null
                waveTimings.streamedFields++
              } else if (frame.stage === 'wave1') {
                progressStage = 'wave1'
                waveTimings.wave1Ms = frame.elapsedMs ?? null
              } else if (frame.stage === 'wave2') {
                progressStage = 'wave2'
                waveTimings.wave2Ms = frame.elapsedMs ?? null
              }
              emit()
            },
          )
          if (finalState) state = finalState
        } else {
          state = await effectiveTransport.ingest({
            sessionId: state!.sessionId,
            kind: 'utterance',
            text: text.trim(),
            summary,
          })
        }
        progressStage = 'idle'
        await syncAutoTransition(wasReady)
        return state
      })
    },

    async ingestImage(args) {
      if (!state) return null
      const wasReady = isStateReadyForSignoff(state)
      return runBusy('正在识别图片材料…', async () => {
        state = await effectiveTransport.ingest({
          sessionId: state!.sessionId,
          kind: 'image',
          imageBase64: args.imageBase64,
          fileName: args.fileName,
          mimeType: args.mimeType,
          summary: args.summary || args.fileName || '图片识别',
        })
        await syncAutoTransition(wasReady)
        return state
      })
    },

    async confirmHypotheses(keys?: string[]) {
      if (!state) return null
      const wasReady = isStateReadyForSignoff(state)
      return runBusy('正在确认推演…', async () => {
        state = await effectiveTransport.confirmHypotheses(state!.sessionId, keys)
        await syncAutoTransition(wasReady)
        return state
      })
    },

    async rejectHypotheses(keys: string[]) {
      if (!state) return null
      return runBusy('正在撤销推演…', async () => {
        state = await effectiveTransport.rejectHypotheses(state!.sessionId, keys)
        return state
      })
    },

    async resolveConflict(key: string, value: unknown) {
      if (!state) return null
      const wasReady = isStateReadyForSignoff(state)
      return runBusy('正在裁决冲突…', async () => {
        state = await effectiveTransport.resolveConflict(state!.sessionId, key, value)
        await syncAutoTransition(wasReady)
        return state
      })
    },

    toggleVaultKey(fieldKey: string, selected?: boolean) {
      const snap = computeSnapshot()
      if (!snap.vaultPlan) return
      if (vaultSelection.size === 0) {
        for (const m of snap.vaultPlan.matched) vaultSelection.set(m.fieldKey, m.selected)
      }
      const cur = vaultSelection.get(fieldKey) ?? true
      vaultSelection.set(fieldKey, selected !== undefined ? selected : !cur)
      emit()
    },

    async applyVaultConsent() {
      const snap = computeSnapshot()
      if (!state || !snap.vaultPlan) return 0
      const chosen = snap.vaultPlan.matched.filter((m) => m.selected)
      if (chosen.length === 0) return 0
      const wasReady = isStateReadyForSignoff(state)
      return runBusy('正在授权预填…', async () => {
        const ordered = [...chosen].sort((a, b) => (a.fieldKey === 'work_status' ? -1 : b.fieldKey === 'work_status' ? 1 : 0))
        for (const item of ordered) {
          if (!state) break
          state = await effectiveTransport.edit(state.sessionId, item.fieldKey, item.resolvedValue)
        }
        await syncAutoTransition(wasReady)
        return ordered.length
      })
    },

    saveToVault() {
      if (!state) return 0
      const count = saveStateToVaultProvider(state, effectiveVaultProvider)
      emit()
      return count
    },

    async createHandoff(args) {
      if (!state || !effectiveTransport.createHandoff) return null
      return runBusy('正在生成协作链接…', async () => {
        const res = await effectiveTransport.createHandoff!({
          sessionId: state!.sessionId,
          allowedKeys: args.allowedKeys,
          assigneeHint: args.assigneeHint,
          note: args.note,
        })
        state = res.state
        return { grantId: res.grant.grantId, handoffPath: res.handoffPath }
      })
    },

    async finalize(confirmPendingHypotheses = false) {
      if (!state) return null
      return runBusy('正在核验并提交…', async () => {
        state = await effectiveTransport.finalize(state!.sessionId, confirmPendingHypotheses)
        await syncAutoTransition()
        return state
      })
    },

    setView(view: IntakeViewId) {
      if (!policy.allowedViews.includes(view)) return
      activeView = view
      emit()
    },

    selectChapter(chapterId: string | null) {
      selectedChapterId = chapterId
      emit()
    },

    openTray(fieldKey: string) {
      activeTrayKey = fieldKey
      emit()
    },

    closeTray() {
      activeTrayKey = null
      emit()
    },

    setInteraction(next: IntakeInteractionConfig) {
      policy = resolveInteractionConfig(next)
      if (!policy.allowedViews.includes(activeView)) {
        activeView = policy.defaultView
      }
      emit()
    },

    async restart() {
      return actions.start(state?.scene.id || options.initialSceneId)
    },
  }

  return {
    getSnapshot: computeSnapshot,
    subscribe(listener) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    actions,
    destroy() {
      destroyed = true
      listeners.clear()
    },
  }
}
