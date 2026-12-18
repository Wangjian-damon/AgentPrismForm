import type { ActiveOptionItem, ImageExtractionOptions } from '../types';
import { CognitiveIntakeSession } from './session';
import type { CognitiveFinalizeResult, CognitiveIntakeSessionOptions, EvidenceAttachmentRef, EvidenceKind, FieldOverlayState, SovereignActionCompletionOptions, SurfaceDirective } from './types';
export interface FormCoreIntakeBridgeSnapshot {
    readonly directive: SurfaceDirective;
    readonly overlays: Record<string, FieldOverlayState>;
}
export type FormCoreIntakeBridgeListener = (snapshot: FormCoreIntakeBridgeSnapshot) => void;
export interface FormCoreIntakeBridge {
    readonly session: CognitiveIntakeSession;
    getSnapshot(): FormCoreIntakeBridgeSnapshot;
    getFieldOverlay(key: string): FieldOverlayState | undefined;
    subscribe(listener: FormCoreIntakeBridgeListener): () => void;
    ingestText(text: string, options?: {
        kind?: EvidenceKind;
        summary?: string;
        fastWave0?: boolean;
        runEntityEnrichmentInline?: boolean;
    }): Promise<FormCoreIntakeBridgeSnapshot>;
    ingestImage(imageBase64: string, options?: {
        imageOptions?: ImageExtractionOptions;
        hintText?: string;
        attachmentRef?: EvidenceAttachmentRef;
        summary?: string;
        runEntityEnrichmentInline?: boolean;
    }): Promise<FormCoreIntakeBridgeSnapshot>;
    confirmField(key: string, choiceIndexOrValue?: number | unknown): Promise<FormCoreIntakeBridgeSnapshot>;
    confirmAllHypotheses(): Promise<FormCoreIntakeBridgeSnapshot>;
    rejectField(key: string): Promise<FormCoreIntakeBridgeSnapshot>;
    resolveConflict(key: string, chosenValue: unknown): Promise<FormCoreIntakeBridgeSnapshot>;
    completeSovereignAction(key: string, value: unknown, options?: SovereignActionCompletionOptions): Promise<FormCoreIntakeBridgeSnapshot>;
    refreshRemoteOptions(targetKeys?: string[]): Promise<Record<string, ActiveOptionItem[]>>;
    finalize(): CognitiveFinalizeResult;
    finalizeAsync(): Promise<CognitiveFinalizeResult>;
    dispose(): void;
}
/**
 * 无头原位伴随式桥接器（Headless Co-pilot Bridge）：
 * 将 CognitiveIntakeSession 无侵入地挂载到任意已有 FormCore + 既有表单渲染壳（如 Vue/React/小程序 TDesign 渲染器），
 * 双向同步人工手改，并输出按字段索引的 FieldOverlayState 供业务表单原位展示 AI 预填与候选确认气泡。
 */
export declare function createFormCoreIntakeBridge(sessionOrOptions: CognitiveIntakeSession | CognitiveIntakeSessionOptions): FormCoreIntakeBridge;
