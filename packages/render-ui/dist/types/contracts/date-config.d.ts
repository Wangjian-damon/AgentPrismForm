/**
 * 日期粒度配置契约（Stage A）。
 * 识别存量 `props.fields` / `extra.nodeProps.fields`（如 `'year'` 参加工作年份、`'month'`、默认 `'day'`）。
 */
export type DateGranularity = 'year' | 'month' | 'day';
export interface ResolvedDateGranularity {
    granularity: DateGranularity;
    tdMode: 'year' | 'month' | 'date';
    format: 'YYYY' | 'YYYY-MM' | 'YYYY-MM-DD';
    nativeFields: 'year' | 'month' | 'day';
    placeholder: string;
}
export declare function resolveDateGranularity(item?: {
    key?: string;
    placeholder?: string;
    props?: Record<string, any>;
    extra?: {
        nodeProps?: Record<string, any>;
    };
} | null): ResolvedDateGranularity;
