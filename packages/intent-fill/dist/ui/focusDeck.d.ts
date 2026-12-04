import type { CognitiveWorkbenchState, UiFieldView } from './transport';
export interface FocusChapter {
    id: string;
    title: string;
    fields: UiFieldView[];
    pendingFields: UiFieldView[];
    hypFields: UiFieldView[];
    filledCount: number;
    totalCount: number;
    isComplete: boolean;
    hasPartialHint: boolean;
    hasTouch: boolean;
}
export interface ContextualEcho {
    headline: string;
    detail: string;
    prompt: string;
}
export interface FocusDeckPlan {
    chapters: FocusChapter[];
    activeChapter: FocusChapter | null;
    echo: ContextualEcho | null;
    totalTracked: number;
    settledCount: number;
    pendingCount: number;
    percent: number;
}
/**
 * 将任意 FormSchema 的当前状态实时组织成「小而美的单焦点主题卡（2~4 项/卡）」，
 * 优先承接用户刚刚提到的语义主题（例如刚说完“我住在珠海” → 立刻只聚焦“居住情况”2 项），
 * 彻底告别一上来甩出 11 个空白控件的“表单墙”。
 */
export declare function buildFocusDeckPlan(state: CognitiveWorkbenchState, opts?: {
    selectedChapterId?: string | null;
    recentTouchedKeys?: Set<string>;
    lastUtterance?: string;
}): FocusDeckPlan;
