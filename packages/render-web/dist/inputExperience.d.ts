/**
 * React Web / WebView 输入体验、只读审阅脱敏与转化埋点契约（零外部依赖）。
 * 与 form-render-ui/src/contracts/{input-experience,telemetry}.ts 保持完全一致的行为语义。
 */
import { type WebLocale } from './i18nMessages';
export type WebKeyboardKind = 'idcard' | 'digit' | 'number' | 'text';
export type WebTelemetryEventType = 'field_focus' | 'field_blur' | 'field_change' | 'field_error' | 'step_change';
export interface WebTelemetryEvent {
    type: WebTelemetryEventType;
    timestamp: number;
    fieldKey?: string;
    fieldType?: string;
    durationMs?: number;
    errorMessage?: string;
    stepIndex?: number;
    stepCount?: number;
}
export type WebTelemetryHandler = (event: WebTelemetryEvent) => void;
export interface WebInputLikeItem {
    key?: string;
    type?: string;
    label?: string;
    props?: {
        keyboardType?: string;
        maxlength?: number;
        decimalPlaces?: number;
        [k: string]: unknown;
    };
}
export declare function resolveWebKeyboardKind(item: WebInputLikeItem | undefined | null): WebKeyboardKind;
export declare function sanitizeWebInput(raw: string, kind: WebKeyboardKind, opts?: {
    maxlength?: number;
    decimalPlaces?: number;
}): string;
/** 展示态视觉分段（仅 UI 展示，绝不污染提交给 FormCore 的原始值） */
export declare function formatWebInputDisplay(raw: string, item: WebInputLikeItem | undefined | null): string;
export declare function stripWebDisplayFormatting(formatted: string, kind: WebKeyboardKind): string;
export declare function isWebSensitiveField(item: WebInputLikeItem | undefined | null): boolean;
export declare function maskWebSensitiveValue(raw: string, item: WebInputLikeItem | undefined | null): string;
export declare function formatWebReviewValue(item: WebInputLikeItem & {
    initOptions?: Array<{
        code: unknown;
        name: string;
    }>;
}, field?: {
    value?: unknown;
    showValue?: string;
}, locale?: WebLocale): string;
export interface WebAlgorithmCheckResult {
    valid: boolean;
    reason?: string;
}
/** GB 11643-1999 18位身份证真实日历日期 + Mod-11 校验位校验 */
export declare function validateWebCnIdcardChecksum(raw: string, locale?: WebLocale): WebAlgorithmCheckResult;
/** 银行卡号 Luhn（Mod-10）校验 */
export declare function validateWebBankCardLuhn(raw: string, locale?: WebLocale): WebAlgorithmCheckResult;
/** 中国大陆手机号 / 可选国际区号校验 */
export declare function validateWebCnMobile(raw: string, opts?: {
    allowInternational?: boolean;
    locale?: WebLocale;
}): WebAlgorithmCheckResult;
export declare function validateWebNumericRange(raw: unknown, opts?: {
    min?: number;
    max?: number;
    allowNegative?: boolean;
    locale?: WebLocale;
}): WebAlgorithmCheckResult;
export declare function validateWebDateRangeValue(raw: unknown, opts?: {
    minDate?: string;
    maxDate?: string;
    allowLongTerm?: boolean;
    locale?: WebLocale;
}): WebAlgorithmCheckResult;
export declare function validateWebUploadFile(file: {
    name?: string;
    size?: number;
    type?: string;
}, opts?: {
    maxSizeMB?: number;
    accept?: string[];
    locale?: WebLocale;
}): WebAlgorithmCheckResult;
export declare function runWebAlgorithmCheck(item: WebInputLikeItem | undefined | null, value: unknown, locale?: WebLocale): WebAlgorithmCheckResult;
