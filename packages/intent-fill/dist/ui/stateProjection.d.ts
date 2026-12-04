import type { FormItem, FormSchema } from '@agentprismform/core';
import type { CognitiveIntakeSession } from '../cognitive';
import type { FieldClaim, ProvenanceLedgerEntry } from '../cognitive/types';
import type { DictionaryBundle } from '../types';
import type { CognitiveWorkbenchState, UiFieldOption, UiSceneSummary } from './transport';
/**
 * 通用会话视图投影器（零 DOM、零 node:* 依赖）：
 * 将任意 FormSchema 驱动的 CognitiveIntakeSession 投影为前端渲染器与无头控制器统一消费的 CognitiveWorkbenchState。
 */
export interface SceneProjectionMeta {
    id: string;
    category?: 'evidence' | 'direct';
    title?: string;
    description?: string;
    badge?: string;
    submitCta?: string;
    issuedTitle?: string;
    samplePasteLabel?: string;
    samplePasteText?: string;
    dictionaryBundle?: DictionaryBundle;
}
export interface ProjectSessionOptions {
    sessionId: string;
    session: CognitiveIntakeSession;
    schema: FormSchema;
    meta?: Partial<SceneProjectionMeta>;
    finalized?: {
        submittedAt: string;
        data: Record<string, unknown>;
        provenanceLedger: ProvenanceLedgerEntry[];
    } | null;
    scenes?: UiSceneSummary[];
    hasSavedProfile?: boolean;
    appliedCount?: number;
    finalizeBlockedReason?: string;
    timings?: {
        ingestMs?: number;
        enrichMs?: number;
    };
}
export declare function resolveFieldOptions(item: FormItem, dictBundle?: DictionaryBundle): UiFieldOption[] | null;
export declare function formatHumanSourceTag(claim?: FieldClaim | null): string;
export declare function inferSceneCategory(schema: FormSchema): 'evidence' | 'direct';
export declare function buildWorkbenchStateFromSession(opts: ProjectSessionOptions): CognitiveWorkbenchState;
