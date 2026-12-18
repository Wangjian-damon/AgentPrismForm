import type { FormSchema } from '@agentprismform/core';
import type { ActiveContextSlice, DictionaryBundle, EntityResolver, FieldPolicyResolver, FieldRiskResolver, FillLocale, FormCoreLike, IntentModelAdapter, RemoteOptionsProvider } from '../types';
import type { SemanticProfileVault, SemanticSlotResolver } from '../profileVault';
export type EvidenceKind = 'utterance' | 'document_text' | 'image' | 'file' | 'url' | 'profile_vault' | 'digital_credential' | 'tool_lookup' | 'handoff' | 'manual_edit' | 'sovereign_receipt';
export interface EvidenceAttachmentRef {
    mimeType: string;
    fileName?: string;
    sizeBytes?: number;
    uri?: string;
}
export interface EvidenceItem {
    readonly evidenceId: string;
    readonly kind: EvidenceKind;
    readonly actorId: string;
    readonly createdAt: string;
    readonly summary: string;
    readonly attachmentRef?: EvidenceAttachmentRef;
    readonly excerpt?: string;
}
export type ClaimTier = 'VERIFIED_FACT' | 'DERIVED_HYPOTHESIS' | 'CONFLICT';
export type DerivationKind = 'direct_input' | 'document_ocr' | 'deterministic_rule' | 'profile_recall' | 'digital_credential' | 'semantic_inference' | 'entity_enrichment' | 'delegated_handoff' | 'agent_patch' | 'sovereign_action';
export type ConfidenceBand = 'high' | 'medium' | 'low';
export interface ClaimAlternative {
    value: unknown;
    displayValue: string;
    sourceHint?: string;
    evidenceId?: string;
    /** 选定该候选项时同步原子回写的关联字段键值（如企业/POI 检索附带回写字段） */
    sideEffects?: Record<string, unknown>;
}
export interface FieldClaim {
    readonly claimId: string;
    readonly key: string;
    readonly label: string;
    readonly value: unknown;
    readonly displayValue: string;
    readonly maskedDisplayValue: string;
    readonly isPii: boolean;
    readonly tier: ClaimTier;
    readonly derivationKind: DerivationKind;
    readonly sourceEvidenceIds: string[];
    readonly sourceSummary: string;
    readonly derivedFromKeys?: string[];
    readonly reason: string;
    /** 可选：来自用户原文的精确原话摘录，用于事实溯源展示 */
    readonly evidenceQuote?: string;
    readonly confidenceBand: ConfidenceBand;
    readonly alternatives?: ClaimAlternative[];
    /** 确认该推演时同步原子回写的关联字段键值 */
    readonly sideEffects?: Record<string, unknown>;
    readonly status: 'active' | 'confirmed' | 'rejected' | 'superseded';
    readonly updatedAt: string;
}
export type DerivationLayer = 'deterministic' | 'semantic_correlation' | 'entity_enrichment';
export type EnrichmentCapability = 'geo_poi' | 'company_registry' | 'web_fetch';
export interface EnrichmentRequest {
    readonly requestId: string;
    readonly capability: EnrichmentCapability;
    readonly queryEntity: string;
    readonly derivedFromKey: string;
    readonly targetKeys: string[];
    readonly privacyRedacted: true;
}
export interface DerivationContext {
    readonly schema: FormSchema;
    readonly activeSlice: ActiveContextSlice;
    readonly facts: ReadonlyMap<string, FieldClaim>;
    readonly activeHypotheses: ReadonlyMap<string, FieldClaim>;
    readonly evidenceList: readonly EvidenceItem[];
    readonly latestEvidence?: EvidenceItem;
    readonly rawText?: string;
    readonly depth: number;
    readonly locale: FillLocale;
    readonly profileVault?: SemanticProfileVault | null;
    readonly dictionaryBundle?: DictionaryBundle | null;
    readonly runtimeFields?: Record<string, any>;
    readonly policyResolver?: FieldPolicyResolver;
}
export interface DerivationProposal {
    key: string;
    value: unknown;
    displayValue?: string;
    tier: 'VERIFIED_FACT' | 'DERIVED_HYPOTHESIS';
    derivationKind: DerivationKind;
    derivedFromKeys?: string[];
    sourceEvidenceIds?: string[];
    sourceSummary?: string;
    reason: string;
    confidenceBand: ConfidenceBand;
    alternatives?: ClaimAlternative[];
    sideEffects?: Record<string, unknown>;
}
export interface DerivationProvider {
    readonly id: string;
    readonly layer: DerivationLayer;
    readonly timeoutMs?: number;
    derive(ctx: DerivationContext): Promise<DerivationProposal[]> | DerivationProposal[];
}
export type ExceptionKind = 'MISSING_DECISION' | 'UNCONFIRMED_HYPOTHESIS' | 'CONFLICT_RESOLUTION' | 'VALIDATION_ERROR' | 'SOVEREIGN_ACTION' | 'DELEGATED_PENDING';
export interface ExceptionItem {
    readonly kind: ExceptionKind;
    readonly key: string;
    readonly label: string;
    readonly type: string;
    readonly required: boolean;
    readonly blocking: boolean;
    readonly message: string;
    readonly placeholder?: string;
    readonly options?: Array<{
        code: string;
        name: string;
    }> | null;
    readonly min?: number;
    readonly max?: number;
    readonly suffix?: string;
    readonly currentValue?: unknown;
    readonly claim?: FieldClaim;
}
export interface ScopedHandoffGrant {
    readonly grantId: string;
    readonly sessionId: string;
    readonly allowedKeys: string[];
    readonly assigneeHint?: string;
    readonly note?: string;
    readonly createdBy: string;
    readonly createdAt: string;
    readonly expiresAt: string;
    readonly status: 'open' | 'completed' | 'revoked';
    readonly completedBy?: string;
    readonly completedAt?: string;
    readonly submittedKeys?: string[];
}
export interface ScopedHandoffFieldView {
    key: string;
    label: string;
    type: string;
    required: boolean;
    placeholder?: string;
    options?: Array<{
        code: string;
        name: string;
    }> | null;
    props?: Record<string, unknown>;
    currentValue?: unknown;
}
export interface ScopedHandoffView {
    grant: ScopedHandoffGrant;
    formTitle: string;
    fields: ScopedHandoffFieldView[];
}
export type SurfaceMode = 'micro_direct' | 'evidence_canvas' | 'review_and_exceptions' | 'sovereign_signoff';
export interface SurfaceDirective {
    readonly mode: SurfaceMode;
    readonly topicHints: string[];
    readonly suggestedArtifacts: string[];
    readonly verifiedClaims: FieldClaim[];
    readonly pendingHypotheses: FieldClaim[];
    readonly weakSuggestions: FieldClaim[];
    readonly conflicts: FieldClaim[];
    readonly missingExceptions: ExceptionItem[];
    readonly validationErrors: ExceptionItem[];
    readonly sovereignActions: ExceptionItem[];
    readonly enrichmentRequests: EnrichmentRequest[];
    readonly activeHandoffs: ScopedHandoffGrant[];
    readonly evidenceList: EvidenceItem[];
    readonly recallCount: number;
    readonly recallLabels: string[];
    readonly progress: {
        filledRequired: number;
        totalRequired: number;
        remainingExceptions: number;
        pendingHypothesesCount: number;
        conflictsCount: number;
        percent: number;
    };
    readonly canFinalize: boolean;
}
export interface ProvenanceLedgerEntry {
    key: string;
    label: string;
    tier: ClaimTier;
    derivationKind: DerivationKind;
    sourceEvidenceIds: string[];
    sourceSummary: string;
    derivedFromKeys?: string[];
    reason: string;
    confirmedAt: string;
}
export interface CognitiveFinalizeResult {
    ok: boolean;
    status: 'finalized' | 'blocked';
    reason?: string;
    data?: Record<string, unknown>;
    provenanceLedger?: ProvenanceLedgerEntry[];
    directive: SurfaceDirective;
}
/** 外部宿主完成主权动作/外跳任务后的标准回执参数 */
export interface SovereignActionCompletionOptions {
    /** 可选：人类可读展示文案（当 value 为复合对象或凭证流水时推荐提供） */
    displayValue?: string;
    /** 可选：证据来源摘要（如“电子签章回执”“人脸核身完成”） */
    sourceSummary?: string;
    /** 可选：外部凭证/流水号，记入证据摘录与溯源账本 */
    receiptId?: string;
    /** 可选：写入原因说明 */
    reason?: string;
    /** 可选：执行者标识，默认 'user' */
    actorId?: string;
    /** 可选：外跳任务完成时顺带回写的关联字段（非红线字段） */
    sideEffects?: Record<string, unknown>;
}
/**
 * 行业领域包 / 企业适配器统一插件契约（独立于内核仓库之外按需接入）：
 * 通过纯组合方式为 CognitiveIntakeSession 注入远程数据、实体解析、策略红线与语义槽扩展。
 */
export interface IntakeDomainPlugin {
    readonly id: string;
    readonly version?: string;
    /** 远程下发 Schema 的无副作用前置清洗（如重名消歧、空标签语义补全） */
    normalizeSchema?(schema: FormSchema): FormSchema;
    /** 自定义字段抽取策略（例如将带外部任务元数据的字段声明为 forbidden 主权红线） */
    classifyFieldPolicy?: FieldPolicyResolver;
    /** 自定义字段风险分级 */
    classifyFieldRisk?: FieldRiskResolver;
    /** 远程/级联字典按需拉取 SPI */
    optionsProvider?: RemoteOptionsProvider;
    /** 远程实体/地址/企业检索解析 SPI（支持结构化候选 alternatives 与多字段 sideEffects 回写） */
    entityResolvers?: EntityResolver[];
    /** 领域自定义衍生推演提供者 */
    derivationProviders?: DerivationProvider[];
    /** 领域扩展语义槽推断器（供 ProfileVault 跨表复用，仍受高敏红线保护） */
    inferSemanticSlot?: SemanticSlotResolver;
}
/** 无头伴随式桥接器按字段输出的原位叠加态（供任意既有表单渲染器直接消费） */
export interface FieldOverlayState {
    readonly key: string;
    readonly status: 'idle' | 'verified' | 'hypothesis' | 'conflict' | 'sovereign_pending' | 'error';
    readonly visible: boolean;
    readonly required: boolean;
    readonly claim?: FieldClaim;
    readonly alternatives?: ClaimAlternative[];
    readonly message?: string;
    readonly canConfirm: boolean;
    readonly canReject: boolean;
    readonly canCompleteSovereign: boolean;
}
export interface CognitiveIntakeSessionOptions {
    schema: FormSchema;
    core: FormCoreLike;
    /** 可选：用于影子 BFS 联动预演的克隆工厂（不传时使用轻量内存安全求值器） */
    createShadowCore?: () => Promise<FormCoreLike>;
    adapter: IntentModelAdapter;
    profileVault?: SemanticProfileVault | null;
    dictionaryBundle?: DictionaryBundle | null;
    derivationProviders?: DerivationProvider[];
    /** 可选：领域领域包 / 企业适配器插件列表（按注册顺序组合） */
    plugins?: IntakeDomainPlugin[];
    /** 可选：直接注入字段策略分类钩子 */
    policyResolver?: FieldPolicyResolver;
    /** 可选：直接注入字段风险分级钩子 */
    riskResolver?: FieldRiskResolver;
    /** 可选：直接注入远程/级联字典提供者列表 */
    optionsProviders?: RemoteOptionsProvider[];
    /** 可选：直接注入结构化实体/搜索解析器列表 */
    entityResolvers?: EntityResolver[];
    /** 可选：finalizeAsync() 是否在存在 serverValidate 时自动调用 core.collectFormDataAsync()，默认 true */
    runServerValidate?: boolean;
    locale?: FillLocale;
    /** 覆盖自动判定的首屏形态（如用户点击「直接逐项填写」逃生门） */
    forceAllFieldsView?: boolean;
}
