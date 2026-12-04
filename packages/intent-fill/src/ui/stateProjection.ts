import type { FormItem, FormSchema } from '@agentprismform/core'
import type { CognitiveIntakeSession } from '../cognitive'
import type { FieldClaim, ProvenanceLedgerEntry } from '../cognitive/types'
import { classifyFieldPolicy, collectSchemaItems, extractStaticOptions } from '../slicer'
import type { DictionaryBundle } from '../types'
import type { CognitiveWorkbenchState, UiFieldOption, UiFieldView, UiGroupView, UiSceneMeta, UiSceneSummary } from './transport'

/**
 * 通用会话视图投影器（零 DOM、零 node:* 依赖）：
 * 将任意 FormSchema 驱动的 CognitiveIntakeSession 投影为前端渲染器与无头控制器统一消费的 CognitiveWorkbenchState。
 */

export interface SceneProjectionMeta {
  id: string
  category?: 'evidence' | 'direct'
  title?: string
  description?: string
  badge?: string
  submitCta?: string
  issuedTitle?: string
  samplePasteLabel?: string
  samplePasteText?: string
  dictionaryBundle?: DictionaryBundle
}

export interface ProjectSessionOptions {
  sessionId: string
  session: CognitiveIntakeSession
  schema: FormSchema
  meta?: Partial<SceneProjectionMeta>
  finalized?: {
    submittedAt: string
    data: Record<string, unknown>
    provenanceLedger: ProvenanceLedgerEntry[]
  } | null
  scenes?: UiSceneSummary[]
  hasSavedProfile?: boolean
  appliedCount?: number
  finalizeBlockedReason?: string
  timings?: {
    ingestMs?: number
    enrichMs?: number
  }
}

export function resolveFieldOptions(item: FormItem, dictBundle?: DictionaryBundle): UiFieldOption[] | null {
  const staticOpts = extractStaticOptions(item)
  if (staticOpts && staticOpts.length > 0) return staticOpts
  const dictOpts = dictBundle?.dictionaries?.[item.key]?.options
  if (Array.isArray(dictOpts) && dictOpts.length > 0) {
    return dictOpts.map((o) => ({ code: o.code, name: o.name }))
  }
  return null
}

export function formatHumanSourceTag(claim?: FieldClaim | null): string {
  if (!claim) return ''
  if (
    claim.status === 'confirmed' &&
    (claim.derivationKind === 'semantic_inference' || claim.derivationKind === 'entity_enrichment')
  ) {
    return '推演已确认'
  }
  switch (claim.derivationKind) {
    case 'document_ocr':
      return '图片识别'
    case 'deterministic_rule':
      return claim.reason?.includes('材料即数据') ? '材料即数据' : '规则推导'
    case 'profile_recall':
      return '本机档案'
    case 'delegated_handoff':
      return '协作补填'
    case 'entity_enrichment':
      return '企业信息库'
    case 'semantic_inference':
      return '常识推演'
    case 'direct_input':
      return claim.sourceSummary === '本人填写' ? '本人填写' : '口述/文本'
    default:
      return claim.sourceSummary || '已核验'
  }
}

export function inferSceneCategory(schema: FormSchema): 'evidence' | 'direct' {
  const items = collectSchemaItems(schema)
  const nonSovereign = items.filter((it) => it.type !== 'agreement' && it.type !== 'signature')
  return nonSovereign.length <= 5 ? 'direct' : 'evidence'
}

export function buildWorkbenchStateFromSession(opts: ProjectSessionOptions): CognitiveWorkbenchState {
  const { session, schema, sessionId } = opts
  const meta = opts.meta || {}
  const directive = session.computeSurfaceDirective()
  const factByKey = new Map(directive.verifiedClaims.map((c) => [c.key, c]))
  const hypByKey = new Map(directive.pendingHypotheses.map((h) => [h.key, h]))
  const weakByKey = new Map(directive.weakSuggestions.map((w) => [w.key, w]))
  const conflictByKey = new Map(directive.conflicts.map((c) => [c.key, c]))
  const errByKey = new Map(directive.validationErrors.map((e) => [e.key, e.message]))

  const allGroups: UiGroupView[] = (schema.groups || []).map((grp: any) => ({
    key: grp.key,
    title: grp.title || '',
    fields: (grp.items || []).map((item: FormItem): UiFieldView => {
      const f: any = session.core.fields[item.key] || {}
      const fact = factByKey.get(item.key)
      const hyp = hypByKey.get(item.key)
      const weak = weakByKey.get(item.key)
      const conflict = conflictByKey.get(item.key)
      const visible =
        Boolean(fact || hyp || weak || conflict) ||
        directive.missingExceptions.some((m) => m.key === item.key) ||
        directive.sovereignActions.some((s) => s.key === item.key) ||
        (typeof f.visible === 'boolean' ? f.visible : item.visible !== false)
      const options = resolveFieldOptions(item, meta.dictionaryBundle)
      const isSovereign = item.type === 'agreement' || item.type === 'signature'
      const rawVal = fact ? fact.value : f.value
      const isPii =
        item.type === 'phone' ||
        item.type === 'idcard' ||
        item.type === 'bankCard' ||
        /(phone|mobile|tel|id_?card|card)/i.test(item.key)

      const isEnSchema = !/[\u4e00-\u9fff]/.test(
        `${schema.title || ''} ${(schema.groups?.[0]?.items || []).slice(0, 3).map((i: any) => i.label || '').join(' ')}`,
      )
      let displayValue = fact?.displayValue || ''
      if (isEnSchema && typeof rawVal === 'boolean') {
        const itemProps: any = item.props || {}
        displayValue = rawVal ? itemProps.activeText || 'Yes' : itemProps.inactiveText || 'No'
      } else if (isEnSchema && Array.isArray(rawVal) && options) {
        displayValue = rawVal.map((v) => options.find((o) => o.code === String(v))?.name || String(v)).join(', ')
      }
      if (!displayValue && rawVal !== undefined && rawVal !== null && rawVal !== '') {
        if (item.type === 'agreement') displayValue = rawVal ? (isEnSchema ? 'Agreed' : '已同意') : ''
        else if (item.type === 'signature') displayValue = rawVal ? (isEnSchema ? 'Signed' : '已手写签名') : ''
        else if (item.type === 'dateRange' && Array.isArray(rawVal)) {
          displayValue = rawVal.filter(Boolean).join(isEnSchema ? ' to ' : ' 至 ')
        } else if (item.type === 'imageUpload' || item.type === 'fileUpload') {
          if (Array.isArray(rawVal) && rawVal.length > 0) {
            const first: any = rawVal[0]
            displayValue = first?.name
              ? isEnSchema
                ? `Attached: ${first.name}`
                : `已附：${first.name}`
              : isEnSchema
                ? `${rawVal.length} file(s)`
                : `已附 ${rawVal.length} 份`
          }
        } else if (typeof rawVal === 'boolean') {
          const itemProps: any = item.props || {}
          displayValue = rawVal ? itemProps.activeText || (isEnSchema ? 'Yes' : '是') : itemProps.inactiveText || (isEnSchema ? 'No' : '否')
        } else if (options) {
          displayValue = Array.isArray(rawVal)
            ? rawVal.map((v) => options.find((o) => o.code === String(v))?.name || String(v)).join(isEnSchema ? ', ' : '、')
            : options.find((o) => o.code === String(rawVal))?.name || String(rawVal)
        } else {
          const itemProps: any = item.props || {}
          const sfx = itemProps.suffix || itemProps.unit || ''
          displayValue = `${rawVal}${sfx}`
        }
      }

      const maskedValue =
        isPii && displayValue.length >= 7 ? `${displayValue.slice(0, 3)}****${displayValue.slice(-4)}` : displayValue

      const missingEx = (directive.missingExceptions || []).find((m) => m.key === item.key)
      const hasMissingPrefill =
        typeof missingEx?.currentValue === 'string' &&
        missingEx.currentValue.trim().length > 0 &&
        !String(missingEx.message || '').startsWith('请补充')
      const prefillVal =
        (rawVal === undefined || rawVal === null || rawVal === '') && hasMissingPrefill
          ? missingEx!.currentValue
          : rawVal

      return {
        key: item.key,
        label: item.label || item.key,
        type: item.type,
        required: Boolean(f.required ?? item.required),
        visible,
        isSovereign,
        policy: classifyFieldPolicy(item),
        placeholder: item.placeholder || '',
        props: item.props || {},
        options,
        value: prefillVal,
        displayValue,
        maskedValue,
        isPii,
        errMsg: errByKey.get(item.key) || '',
        tier: conflict ? 'conflict' : fact ? 'verified' : hyp ? 'hypothesis' : weak ? 'weak' : 'empty',
        sourceTag: fact ? formatHumanSourceTag(fact) : hyp ? formatHumanSourceTag(hyp) : '',
        claimReason: fact?.reason || hyp?.reason || weak?.reason || (hasMissingPrefill ? missingEx!.message : ''),
        ...(fact?.evidenceQuote ? { evidenceQuote: fact.evidenceQuote } : {}),
      }
    }),
  }))

  const sovereignFields = allGroups.flatMap((g: UiGroupView) => g.fields).filter((f: UiFieldView) => f.isSovereign && f.visible)
  const dossierFields = allGroups
    .flatMap((g: UiGroupView) => g.fields)
    .filter((f: UiFieldView) => !f.isSovereign && f.visible && (f.tier === 'verified' || (f.displayValue && f.displayValue.length > 0)))

  const totalFields = collectSchemaItems(schema).length
  const category = meta.category || inferSceneCategory(schema)
  const isEnRoot = !/[\u4e00-\u9fff]/.test(
    `${meta.title || schema.title || ''} ${(schema.groups?.[0]?.items || []).slice(0, 3).map((i: any) => i.label || '').join(' ')}`,
  )
  const sceneTitle = meta.title || schema.title || (isEnRoot ? 'Form Intake' : '信息登记表')
  const scene: UiSceneMeta = {
    id: meta.id || schema.storageKey || 'dynamic_schema',
    category,
    title: sceneTitle,
    description: meta.description ?? schema.description ?? '',
    badge: meta.badge || (isEnRoot ? 'Smart Intake' : category === 'direct' ? '轻短表 · 直达填写' : '通用智能表单'),
    submitCta: meta.submitCta || (isEnRoot ? 'Confirm & Submit' : '核对无误，确认提交'),
    issuedTitle: meta.issuedTitle || (isEnRoot ? `${sceneTitle} Submitted` : `${sceneTitle.replace(/表$|申请表$/, '')}已受理`),
    samplePasteLabel: meta.samplePasteLabel,
    samplePasteText: meta.samplePasteText,
    totalFields,
  }

  return {
    ok: true,
    sessionId,
    scene,
    directive: {
      ...directive,
      verifiedClaims: directive.verifiedClaims.map((c) => ({ ...c, sourceTag: formatHumanSourceTag(c) })),
      pendingHypotheses: directive.pendingHypotheses.map((h) => ({ ...h, sourceTag: formatHumanSourceTag(h) })),
      weakSuggestions: directive.weakSuggestions.map((w) => ({ ...w, sourceTag: formatHumanSourceTag(w) })),
    },
    forceAllFieldsView: session.forceAllFieldsView,
    allGroups,
    sovereignFields,
    dossierFields,
    hasSavedProfile: Boolean(opts.hasSavedProfile),
    finalized: opts.finalized ?? null,
    scenes:
      opts.scenes && opts.scenes.length > 0
        ? opts.scenes
        : [
            {
              id: scene.id,
              category: scene.category,
              menuLabel: scene.title,
              badge: scene.badge,
            },
          ],
    ...(opts.appliedCount !== undefined ? { appliedCount: opts.appliedCount } : {}),
    ...(opts.finalizeBlockedReason ? { finalizeBlockedReason: opts.finalizeBlockedReason } : {}),
    ...(opts.timings ? { timings: opts.timings } : {}),
  }
}
