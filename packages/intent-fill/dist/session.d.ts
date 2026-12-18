import type { FormSchema } from '@agentprismform/core';
import { DictionaryMatcher } from './dictionaries';
import type { ActiveContextSlice, AppliedFieldItem, DictionaryBundle, DictionaryFieldState, FieldProposalItem, FillLocale, FillMode, FillPlan, FormCoreLike, ImageExtractionOptions, IntentFillSessionOptions, IntentModelAdapter, IntentTurnResult, ReadinessReport } from './types';
/**
 * IntentFillSession：
 * 围绕真实 FormCore 的确定性语义填表会话：
 * 1) Revision-Ticket 并发竞态防覆写（源自 SLM FillSession）
 * 2) 三桶策略与风险矩阵（CRITICAL / 覆写保护强制 CONFIRM，源自 SLM form-runtime）
 * 3) 多趟 BFS 联动解锁（同句中触发字段 + 被展开字段一次完成）
 * 4) DictionaryMatcher 原话暂存与版本化字典解析
 * 5) 确定性缺口与下一步追问计算（inspectReadiness）
 */
export declare class IntentFillSession {
    readonly schema: FormSchema;
    readonly core: FormCoreLike;
    readonly adapter: IntentModelAdapter;
    readonly dictionaries: DictionaryMatcher;
    private readonly itemsByKey;
    private readonly dictionaryFieldSet;
    private readonly criticalFieldSet;
    private readonly reviewCritical;
    private readonly protectOverwrite;
    private readonly enableFastPath;
    private readonly policyResolver?;
    private readonly riskResolver?;
    mode: FillMode;
    locale: FillLocale;
    revision: number;
    private sequence;
    private activeTicket;
    private pendingMap;
    private touchedKeys;
    private recentlyUpdatedKeys;
    constructor(options: IntentFillSessionOptions);
    private classifyItemPolicy;
    setMode(mode: FillMode): void;
    setLocale(locale: FillLocale): void;
    invalidate(): void;
    /**
     * 用户手动编辑某字段时调用：递增版本号，立刻作废所有在途的异步模型抽取结果。
     */
    manualEdit(key: string, value: unknown): void;
    /**
     * 焦点卡快捷芯片直达（1ms）：视为用户主动点选，直接写入 FormCore 并刷新 BFS 联动与 FillPlan。
     */
    applyQuickChip(key: string, value: unknown): IntentTurnResult;
    getFillPlan(): FillPlan;
    loadDictionaries(bundle: DictionaryBundle): DictionaryFieldState[];
    chooseDictionaryCandidate(key: string, candidateId: string, token: string): DictionaryFieldState;
    getActiveSlice(): ActiveContextSlice;
    getPendingProposals(): FieldProposalItem[];
    confirmPending(keys?: string[]): AppliedFieldItem[];
    rejectPending(keys?: string[]): void;
    extractFromText(text: string, options?: {
        signal?: {
            aborted: boolean;
            addEventListener?: (...args: any[]) => void;
        };
    }): Promise<IntentTurnResult>;
    /**
     * 多模态图片直出成卡：支持拍名片、聊天截图、证件/工牌照片直接走本地视觉模型抽槽，
     * 复用完全相同的 Revision-Ticket、两趟 BFS 联动、主权红线拦截与风险确认矩阵。
     */
    extractFromImage(imageBase64: string, options?: ImageExtractionOptions): Promise<IntentTurnResult>;
    private applyRawExtractionResult;
    inspectReadiness(): ReadinessReport;
    private buildNextPrompt;
    private snapshotVisibleKeys;
}
