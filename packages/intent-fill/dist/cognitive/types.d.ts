import type { FormSchema } from '@agentprismform/core';
import type { ActiveContextSlice, DictionaryBundle, FillLocale, FormCoreLike, IntentModelAdapter } from '../types';
import type { SemanticProfileVault } from '../profileVault';
export type EvidenceKind = 'utterance' | 'document_text' | 'image' | 'file' | 'url' | 'profile_vault' | 'digital_credential' | 'tool_lookup' | 'handoff' | 'manual_edit';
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
export type DerivationKind = 'direct_input' | 'document_ocr' | 'deterministic_rule' | 'profile_recall' | 'digital_credential' | 'semantic_inference' | 'entity_enrichment' | 'delegated_handoff' | 'agent_patch';
export type ConfidenceBand = 'high' | 'medium' | 'low';
export interface ClaimAlternative {
    value: unknown;
    displayValue: string;
    sourceHint?: string;
    evidenceId?: string;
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
}
export interface DerivationProposal {
    key: string;
    value: unknown;
    tier: 'VERIFIED_FACT' | 'DERIVED_HYPOTHESIS';
    derivationKind: DerivationKind;
    derivedFromKeys?: string[];
    sourceEvidenceIds?: string[];
    sourceSummary?: string;
    reason: string;
    confidenceBand: ConfidenceBand;
    alternatives?: ClaimAlternative[];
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
export interface CognitiveIntakeSessionOptions {
    schema: FormSchema;
    core: FormCoreLike;
    /** 可选：用于影子 BFS 联动预演的克隆工厂（不传时使用轻量内存安全求值器） */
    createShadowCore?: () => Promise<FormCoreLike>;
    adapter: IntentModelAdapter;
    profileVault?: SemanticProfileVault | null;
    dictionaryBundle?: DictionaryBundle | null;
    derivationProviders?: DerivationProvider[];
    locale?: FillLocale;
    /** 覆盖自动判定的首屏形态（如用户点击「直接逐项填写」逃生门） */
    forceAllFieldsView?: boolean;
}
