import type { FormSchema } from '@agentprismform/core';
import type { StandardJsonSchema } from '../jsonSchemaAdapter';
import { type HostProfileInput, type IntakeProviderRegistry, type ProfileVaultProvider } from '../providers';
import type { IntentModelAdapter } from '../types';
import { type FocusDeckPlan } from './focusDeck';
import { type IntakeInteractionConfig, type ResolvedInteractionConfig } from './interaction';
import { type VaultMatchPlan } from './localVault';
import { type LivingProseDocument } from './proseComposer';
import type { SceneProjectionMeta } from './stateProjection';
import type { IntakeViewId } from './surfaceCatalog';
import type { CognitiveIntakeTransport, CognitiveWorkbenchState } from './transport';
/**
 * 框架无关无头控制器（Headless Intake Controller · 零 DOM / 零 node:* 依赖）：
 * React / Vue / TDesign / Ant Design / Tailwind / 微信小程序开发者可直接调用 `createIntakeController()`，
 * 100% 自绘 UI 与皮肤，同时完整复用底层认知状态机、聚焦分章、言笺成文、连填跳转、资料授权差量计算与 5 大 SPI。
 */
export interface IntakeControllerOptions {
    /** 标准传输层（HTTP 或 Local）；若未传且提供了 schema，则自动创建零后端本地传输层 */
    transport?: CognitiveIntakeTransport;
    /** 快捷传入任意 FormSchema 或标准 JSON Schema（无需后端服务即可直接运行完整认知引擎） */
    schema?: FormSchema | StandardJsonSchema;
    sceneMeta?: Partial<SceneProjectionMeta>;
    /** 外部能力 SPI 注册表（OCR / 地址 / 企业 / 语音 / 资料袋） */
    providers?: IntakeProviderRegistry;
    /** 可选提取模型适配器 */
    extractionAdapter?: IntentModelAdapter;
    /** 宿主登录态资料快捷注入 */
    hostProfile?: HostProfileInput;
    /** 自定义资料授权提供方 */
    vaultProvider?: ProfileVaultProvider;
    /** 初始场景 ID */
    initialSceneId?: string;
    /** 交互策略配置 */
    interaction?: IntakeInteractionConfig;
    /** 最终提交完成回调（写入业务系统 / DataHub / Webhook） */
    onComplete?: (finalized: NonNullable<CognitiveWorkbenchState['finalized']>, state: CognitiveWorkbenchState) => void | Promise<void>;
}
export interface IntakeControllerSnapshot {
    ready: boolean;
    busyLabel: string;
    error: string | null;
    state: CognitiveWorkbenchState | null;
    focusPlan: FocusDeckPlan | null;
    proseDoc: LivingProseDocument | null;
    vaultPlan: VaultMatchPlan | null;
    activeView: IntakeViewId;
    selectedChapterId: string | null;
    activeTrayKey: string | null;
    interaction: ResolvedInteractionConfig;
    vaultSelection: Record<string, boolean>;
    progressStage: 'idle' | 'wave0' | 'llm_field' | 'wave1' | 'wave2';
    lastStreamFieldKey: string | null;
    waveTimings: {
        wave0Ms: number | null;
        wave1Ms: number | null;
        wave2Ms: number | null;
        streamedFields: number;
    };
}
export interface IntakeController {
    getSnapshot(): IntakeControllerSnapshot;
    subscribe(listener: (snapshot: IntakeControllerSnapshot) => void): () => void;
    actions: {
        start(sceneId?: string): Promise<CognitiveWorkbenchState>;
        editField(key: string, value: unknown, opts?: {
            autoAdvanceTray?: boolean;
        }): Promise<CognitiveWorkbenchState | null>;
        ingestText(text: string, summary?: string): Promise<CognitiveWorkbenchState | null>;
        ingestImage(args: {
            imageBase64: string;
            fileName?: string;
            mimeType?: string;
            summary?: string;
        }): Promise<CognitiveWorkbenchState | null>;
        confirmHypotheses(keys?: string[]): Promise<CognitiveWorkbenchState | null>;
        rejectHypotheses(keys: string[]): Promise<CognitiveWorkbenchState | null>;
        resolveConflict(key: string, value: unknown): Promise<CognitiveWorkbenchState | null>;
        toggleVaultKey(fieldKey: string, selected?: boolean): void;
        applyVaultConsent(): Promise<number>;
        saveToVault(): number;
        createHandoff(args: {
            allowedKeys: string[];
            assigneeHint?: string;
            note?: string;
        }): Promise<{
            grantId: string;
            handoffPath: string;
        } | null>;
        finalize(confirmPendingHypotheses?: boolean): Promise<CognitiveWorkbenchState | null>;
        setView(view: IntakeViewId): void;
        selectChapter(chapterId: string | null): void;
        openTray(fieldKey: string): void;
        closeTray(): void;
        setInteraction(next: IntakeInteractionConfig): void;
        restart(): Promise<CognitiveWorkbenchState>;
    };
    destroy(): void;
}
export declare function createIntakeController(options: IntakeControllerOptions): IntakeController;
