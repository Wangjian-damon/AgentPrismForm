import type { ActiveOptionItem, ImageExtractionOptions } from '../types'
import { CognitiveIntakeSession } from './session'
import type {
  CognitiveFinalizeResult,
  CognitiveIntakeSessionOptions,
  EvidenceAttachmentRef,
  EvidenceKind,
  FieldOverlayState,
  SovereignActionCompletionOptions,
  SurfaceDirective,
} from './types'

export interface FormCoreIntakeBridgeSnapshot {
  readonly directive: SurfaceDirective
  readonly overlays: Record<string, FieldOverlayState>
}

export type FormCoreIntakeBridgeListener = (snapshot: FormCoreIntakeBridgeSnapshot) => void

export interface FormCoreIntakeBridge {
  readonly session: CognitiveIntakeSession
  getSnapshot(): FormCoreIntakeBridgeSnapshot
  getFieldOverlay(key: string): FieldOverlayState | undefined
  subscribe(listener: FormCoreIntakeBridgeListener): () => void
  ingestText(
    text: string,
    options?: {
      kind?: EvidenceKind
      summary?: string
      fastWave0?: boolean
      runEntityEnrichmentInline?: boolean
    },
  ): Promise<FormCoreIntakeBridgeSnapshot>
  ingestImage(
    imageBase64: string,
    options?: {
      imageOptions?: ImageExtractionOptions
      hintText?: string
      attachmentRef?: EvidenceAttachmentRef
      summary?: string
      runEntityEnrichmentInline?: boolean
    },
  ): Promise<FormCoreIntakeBridgeSnapshot>
  confirmField(key: string, choiceIndexOrValue?: number | unknown): Promise<FormCoreIntakeBridgeSnapshot>
  confirmAllHypotheses(): Promise<FormCoreIntakeBridgeSnapshot>
  rejectField(key: string): Promise<FormCoreIntakeBridgeSnapshot>
  resolveConflict(key: string, chosenValue: unknown): Promise<FormCoreIntakeBridgeSnapshot>
  completeSovereignAction(
    key: string,
    value: unknown,
    options?: SovereignActionCompletionOptions,
  ): Promise<FormCoreIntakeBridgeSnapshot>
  refreshRemoteOptions(targetKeys?: string[]): Promise<Record<string, ActiveOptionItem[]>>
  finalize(): CognitiveFinalizeResult
  finalizeAsync(): Promise<CognitiveFinalizeResult>
  dispose(): void
}

function projectFieldOverlays(session: CognitiveIntakeSession, directive: SurfaceDirective): Record<string, FieldOverlayState> {
  const overlays: Record<string, FieldOverlayState> = {}
  const verifiedByKey = new Map(directive.verifiedClaims.map((c) => [c.key, c]))
  const hypoByKey = new Map(
    [...directive.pendingHypotheses, ...directive.weakSuggestions].map((h) => [h.key, h]),
  )
  const conflictByKey = new Map(directive.conflicts.map((c) => [c.key, c]))
  const errByKey = new Map(directive.validationErrors.map((e) => [e.key, e]))
  const sovereignByKey = new Map(directive.sovereignActions.map((s) => [s.key, s]))

  for (const group of session.schema.groups || []) {
    for (const item of group.items || []) {
      const k = item.key
      const f = session.core.fields[k] || {}
      const visible = typeof f.visible === 'boolean' ? f.visible : item.visible !== false
      const required = Boolean(f.required ?? item.required)

      const conflict = conflictByKey.get(k)
      const err = errByKey.get(k)
      const sovereign = sovereignByKey.get(k)
      const hypo = hypoByKey.get(k)
      const verified = verifiedByKey.get(k)

      if (conflict) {
        overlays[k] = {
          key: k,
          status: 'conflict',
          visible,
          required,
          claim: conflict,
          alternatives: conflict.alternatives,
          message: conflict.reason,
          canConfirm: true,
          canReject: false,
          canCompleteSovereign: false,
        }
      } else if (err) {
        overlays[k] = {
          key: k,
          status: 'error',
          visible,
          required,
          claim: verified || hypo,
          message: err.message,
          canConfirm: false,
          canReject: false,
          canCompleteSovereign: Boolean(sovereign),
        }
      } else if (sovereign) {
        overlays[k] = {
          key: k,
          status: 'sovereign_pending',
          visible,
          required,
          message: sovereign.message,
          canConfirm: false,
          canReject: false,
          canCompleteSovereign: true,
        }
      } else if (hypo) {
        overlays[k] = {
          key: k,
          status: 'hypothesis',
          visible,
          required,
          claim: hypo,
          alternatives: hypo.alternatives,
          message: hypo.reason,
          canConfirm: true,
          canReject: true,
          canCompleteSovereign: false,
        }
      } else if (verified) {
        overlays[k] = {
          key: k,
          status: 'verified',
          visible,
          required,
          claim: verified,
          message: verified.reason,
          canConfirm: false,
          canReject: false,
          canCompleteSovereign: false,
        }
      } else {
        overlays[k] = {
          key: k,
          status: 'idle',
          visible,
          required,
          canConfirm: false,
          canReject: false,
          canCompleteSovereign: false,
        }
      }
    }
  }
  return overlays
}

/**
 * 无头原位伴随式桥接器（Headless Co-pilot Bridge）：
 * 将 CognitiveIntakeSession 无侵入地挂载到任意已有 FormCore + 既有表单渲染壳（如 Vue/React/小程序 TDesign 渲染器），
 * 双向同步人工手改，并输出按字段索引的 FieldOverlayState 供业务表单原位展示 AI 预填与候选确认气泡。
 */
export function createFormCoreIntakeBridge(
  sessionOrOptions: CognitiveIntakeSession | CognitiveIntakeSessionOptions,
): FormCoreIntakeBridge {
  const session =
    sessionOrOptions instanceof CognitiveIntakeSession
      ? sessionOrOptions
      : new CognitiveIntakeSession(sessionOrOptions)

  const listeners = new Set<FormCoreIntakeBridgeListener>()
  let internalWriteDepth = 0
  let disposed = false

  const buildSnapshot = (directive?: SurfaceDirective): FormCoreIntakeBridgeSnapshot => {
    const dir = directive || session.computeSurfaceDirective()
    return {
      directive: dir,
      overlays: projectFieldOverlays(session, dir),
    }
  }

  let latestSnapshot = buildSnapshot()

  const emit = (directive?: SurfaceDirective): FormCoreIntakeBridgeSnapshot => {
    latestSnapshot = buildSnapshot(directive)
    for (const fn of [...listeners]) {
      try {
        fn(latestSnapshot)
      } catch {
        // isolate subscriber errors
      }
    }
    return latestSnapshot
  }

  const withInternalWrite = async <T>(fn: () => Promise<T>): Promise<T> => {
    internalWriteDepth++
    try {
      return await fn()
    } finally {
      internalWriteDepth--
    }
  }

  // 订阅宿主演示壳 / 用户在 FormCore 中的手工修改，避免两套状态脱节
  const onCoreAfterChange = (payload: any) => {
    if (disposed || internalWriteDepth > 0) return
    const key = typeof payload?.key === 'string' ? payload.key : ''
    if (!key) return
    const value = payload.value !== undefined ? payload.value : session.core.fields[key]?.value
    void withInternalWrite(async () => {
      const dir = await session.setManualField(key, value)
      emit(dir)
    })
  }

  if (typeof session.core.on === 'function') {
    session.core.on('afterChange', onCoreAfterChange)
  }

  return {
    session,
    getSnapshot() {
      return latestSnapshot
    },
    getFieldOverlay(key: string) {
      return latestSnapshot.overlays[key]
    },
    subscribe(listener: FormCoreIntakeBridgeListener) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    async ingestText(text, options) {
      const dir = await withInternalWrite(() =>
        session.ingestEvidence({
          kind: options?.kind || 'utterance',
          text,
          summary: options?.summary,
          fastWave0: options?.fastWave0,
          runEntityEnrichmentInline: options?.runEntityEnrichmentInline,
        }),
      )
      return emit(dir)
    },
    async ingestImage(imageBase64, options) {
      const dir = await withInternalWrite(() =>
        session.ingestEvidence({
          kind: 'image',
          imageBase64,
          text: options?.hintText,
          imageOptions: options?.imageOptions,
          attachmentRef: options?.attachmentRef,
          summary: options?.summary,
          runEntityEnrichmentInline: options?.runEntityEnrichmentInline,
        }),
      )
      return emit(dir)
    },
    async confirmField(key, choiceIndexOrValue) {
      const dir = await withInternalWrite(() =>
        choiceIndexOrValue !== undefined
          ? session.confirmHypothesisAlternative(key, choiceIndexOrValue)
          : session.confirmHypotheses([key]),
      )
      return emit(dir)
    },
    async confirmAllHypotheses() {
      const dir = await withInternalWrite(() => session.confirmHypotheses())
      return emit(dir)
    },
    async rejectField(key) {
      const dir = await withInternalWrite(() => session.rejectHypotheses([key]))
      return emit(dir)
    },
    async resolveConflict(key, chosenValue) {
      const dir = await withInternalWrite(() => session.resolveConflict(key, chosenValue))
      return emit(dir)
    },
    async completeSovereignAction(key, value, options) {
      const dir = await withInternalWrite(() => session.completeSovereignAction(key, value, options))
      return emit(dir)
    },
    async refreshRemoteOptions(targetKeys) {
      const refreshed = await withInternalWrite(() => session.refreshRemoteOptions(targetKeys))
      emit()
      return refreshed
    },
    finalize() {
      const res = session.finalize()
      emit(res.directive)
      return res
    },
    async finalizeAsync() {
      const res = await withInternalWrite(() => session.finalizeAsync())
      emit(res.directive)
      return res
    },
    dispose() {
      disposed = true
      listeners.clear()
      if (typeof session.core.off === 'function') {
        session.core.off('afterChange', onCoreAfterChange)
      }
    },
  }
}
