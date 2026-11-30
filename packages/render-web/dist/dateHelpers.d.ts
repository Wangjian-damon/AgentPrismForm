import { type WebLocale } from './i18nMessages';
/**
 * React Web 日期粒度辅助模块（与 form-render-ui date-config 对齐）。
 */
export type WebDateGranularity = 'year' | 'month' | 'day';
export interface ResolvedWebDateGranularity {
    granularity: WebDateGranularity;
    format: 'YYYY' | 'YYYY-MM' | 'YYYY-MM-DD';
    placeholder: string;
}
export declare function resolveWebDateGranularity(item?: {
    key?: string;
    placeholder?: string;
    props?: Record<string, any>;
    extra?: {
        nodeProps?: Record<string, any>;
    };
} | null, locale?: WebLocale): ResolvedWebDateGranularity;
