/**
 * Search 控件配置契约（半页）。
 *
 * Schema：`item.props.searchApi` / `searchType` / `reqExtraKeys` /
 * `valueCustomKey` / `extraResKeys`（见 @agentprismform/core ControlProps）。
 * 可选扩展：`debounceMs` / `minChars` / `allowFreeText`（未进 ControlProps 类型时仍可读）。
 *
 * 请求优先级：
 * 1. `formCore.fetchApi(searchApi, { keywords, searchType, ...reqExtra })`
 * 2. 宿主 `searchSuggest(query, { item })`
 * 3. Lab 本地样例（公司名）
 *
 * 回填：选中 → `{ code, name }` + `extraResKeys`；自由输入（默认允许）blur → `{ name, code: name }`，
 * eventType=`searchChange`。
 *
 * UI：对齐 tdesign-mobile-vue Search（shape=square，resultList 为 name 列表）。
 */
export declare const SEARCH_DEFAULTS: {
    readonly debounceMs: 300;
    readonly minChars: 1;
    readonly allowFreeText: true;
    readonly shape: "square";
};
export type SearchReqExtraKey = {
    type?: string;
    key: string;
    sourcePath?: string;
};
export type SearchResultOption = {
    code: string;
    name: string;
    /** 原始行，便于 extraResKeys 取值 */
    raw?: Record<string, unknown>;
};
export declare function resolveSearchDebounceMs(props?: {
    debounceMs?: number;
}): number;
export declare function resolveSearchMinChars(props?: {
    minChars?: number;
}): number;
/** 从 fetchApi / 宿主返回值抽出列表 */
export declare function extractSearchList(res: unknown): any[];
/**
 * 规范化联想项。
 * `valueCustomKey`：用该字段作为展示名（默认 name）。
 */
export declare function normalizeSearchResults(res: unknown, opts?: {
    valueCustomKey?: string;
}): SearchResultOption[];
/** 选中项 → FormCore 值；extraResKeys 合并进 value 对象 */
export declare function mapSearchPickToValue(opt: SearchResultOption, extraResKeys?: string[]): Record<string, unknown>;
export declare function mapFreeTextToSearchValue(text: string): {
    code: string;
    name: string;
} | '';
/** 组装 fetchApi injects：keywords + searchType + reqExtraKeys 对应表单字段值 */
export declare function buildSearchFetchInjects(keywords: string, props?: {
    searchType?: string;
    reqExtraKeys?: SearchReqExtraKey[];
}, fields?: Record<string, {
    value?: unknown;
    city?: string;
    showValue?: string;
} | undefined>): Record<string, unknown>;
export declare function resolveAllowFreeText(props?: {
    allowFreeText?: boolean;
}): boolean;
