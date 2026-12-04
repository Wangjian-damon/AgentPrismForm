import { SemanticProfileVault, type RecallPreviewItem } from './profileVault';
import type { IntentFillSession } from './session';
import type { ActiveOptionItem, DictionaryBundle, FieldProposalItem, FillLocale, ImageExtractionOptions, IntentTurnResult, ReadinessReport } from './types';
export type SpeedFillViewMode = 'all' | 'remaining';
export interface SpeedFillFieldView {
    key: string;
    label: string;
    type: string;
    required: boolean;
    visible: boolean;
    disabled: boolean;
    value: unknown;
    isFilled: boolean;
    isSovereign: boolean;
    isPii: boolean;
    displayValue: string;
    maskedDisplayValue: string;
    errMsg: string;
    placeholder: string;
    options: ActiveOptionItem[] | null;
    min?: number;
    max?: number;
    suffix?: string;
}
export interface SpeedFillGroupView {
    key: string;
    title: string;
    fields: SpeedFillFieldView[];
}
export interface SpeedFillBoostNotice {
    source: 'text' | 'image' | 'recall' | 'confirm';
    count: number;
    labels: string[];
    message: string;
}
export interface SpeedFillViewState {
    title: string;
    locale: FillLocale;
    viewMode: SpeedFillViewMode;
    progress: {
        filledRequired: number;
        totalRequired: number;
        remainingRequired: number;
        totalVisible: number;
        percent: number;
        complete: boolean;
    };
    filledSummary: SpeedFillFieldView[];
    visibleGroups: SpeedFillGroupView[];
    recallPreview: {
        count: number;
        items: RecallPreviewItem[];
    };
    pendingConfirm: FieldProposalItem[];
    lastBoost: SpeedFillBoostNotice | null;
    readiness: ReadinessReport;
}
export interface SpeedFillControllerOptions {
    session: IntentFillSession;
    profileVault?: SemanticProfileVault | null;
    dictionaryBundle?: DictionaryBundle | null;
    /** 批量填满 >= 该项数且表单总可见字段 >= autoCollapseMinFields 时，自动切到「只看未填」视图 */
    autoCollapseThreshold?: number;
    autoCollapseMinFields?: number;
}
export interface SpeedFillController {
    getState(): SpeedFillViewState;
    subscribe(listener: (state: SpeedFillViewState) => void): () => void;
    setViewMode(mode: SpeedFillViewMode): SpeedFillViewState;
    expandFieldForEdit(key: string): {
        key: string;
        state: SpeedFillViewState;
    };
    setField(key: string, value: unknown): SpeedFillViewState;
    fillFromText(text: string, options?: {
        signal?: {
            aborted: boolean;
            addEventListener?: (...args: any[]) => void;
        };
    }): Promise<{
        turn: IntentTurnResult;
        state: SpeedFillViewState;
    }>;
    fillFromImage(imageBase64: string, options?: ImageExtractionOptions): Promise<{
        turn: IntentTurnResult;
        state: SpeedFillViewState;
    }>;
    applyProfileRecall(): {
        applied: RecallPreviewItem[];
        state: SpeedFillViewState;
    };
    confirmPending(keys?: string[]): SpeedFillViewState;
    rejectPending(keys?: string[]): SpeedFillViewState;
    finalize(): {
        ok: boolean;
        data?: Record<string, unknown>;
        state: SpeedFillViewState;
    };
}
/**
 * 通用无头极速填表控制器（100% 零 Node 依赖，框架无关，可挂载于 Vue 3 / React 18 / 小程序 / 独立 HTML）：
 * - 默认「表单即主场」（viewMode = 'all'），短表零心智负担直接点完；
 * - 一次批量文本/语音/识图或本机语义档案沿用填满多栏后，自动切至「只看未填」（remaining），折叠已填项为核对胶囊；
 * - 全程受 FormCore 校验、两趟 BFS 联动与主权红线护栏保护。
 */
export declare function createSpeedFillController(options: SpeedFillControllerOptions): SpeedFillController;
