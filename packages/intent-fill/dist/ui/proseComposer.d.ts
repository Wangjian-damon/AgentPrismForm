import type { CognitiveWorkbenchState, UiFieldView } from './transport';
export type ProseSegment = {
    kind: 'text';
    text: string;
} | {
    kind: 'slot';
    field: UiFieldView;
    fallbackPlaceholder: string;
};
export interface ProseRelayHint {
    role: string;
    buttonLabel: string;
    keys: string[];
}
/**
 * 宿主自定义自然语言段落模板：支持使用 `{fieldKey}` 或 `{{fieldKey}}` 引用任意 FormSchema 字段，
 * 自动跳过当前条件隐藏字段；未在模板中提及的可见字段会自动安全兜底附加，绝不遗漏必填项。
 */
export interface ProseParagraphTemplate {
    id?: string;
    label?: string;
    template: string;
    relayRole?: string;
    relayLabel?: string;
}
export interface ProseParagraph {
    id: string;
    label?: string;
    segments: ProseSegment[];
    relayHint?: ProseRelayHint;
}
export interface ProseWhisperAction {
    kind: 'conflict' | 'hypothesis' | 'quick_pick' | 'partial_address' | 'signoff_ready' | 'none';
    field?: UiFieldView;
    headline: string;
    subtext?: string;
    hypValue?: string;
}
export interface LivingProseDocument {
    title: string;
    subtitle: string;
    paragraphs: ProseParagraph[];
    allSlots: UiFieldView[];
    focusedKey: string | null;
    whisper: ProseWhisperAction;
    settledCount: number;
    totalTracked: number;
    percent: number;
}
export declare function findNextUnfilledSlot(doc: LivingProseDocument, state: CognitiveWorkbenchState, afterKey: string): UiFieldView | null;
/**
 * 将任意 FormSchema 实时编织为一份“大字号中文自然语言完形活文档（Living Prose）”，
 * 同时计算出此刻底栏上方唯一应该轻声提示用户的“下一步灵动微动作（Whisper Action）”。
 */
export declare function buildLivingProseDocument(state: CognitiveWorkbenchState, opts?: {
    selectedKey?: string | null;
    recentTouchedKeys?: Set<string>;
    customTemplates?: ProseParagraphTemplate[];
}): LivingProseDocument;
