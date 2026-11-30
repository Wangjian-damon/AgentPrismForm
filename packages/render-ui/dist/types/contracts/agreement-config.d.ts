/**
 * 协议控件配置契约（Stage A）。
 * 支持存量 `extra.nodeProps.true_value` / `false_value` 值映射与多协议 `agreements` / `agreementlist`。
 * 向后兼容红线：仅当 `extra.nodeProps` 显式存在 `true_value` 或 `false_value` 时才替换默认布尔值。
 */
export interface AgreementDocItem {
    title: string;
    url?: string;
    content?: string;
}
export interface ResolvedAgreementConfig {
    hasCustomValues: boolean;
    trueValue: unknown;
    falseValue: unknown;
    displayLabel: string;
    agreements: AgreementDocItem[];
    hasAgreementLinks: boolean;
}
export declare function resolveAgreementConfig(item?: {
    key?: string;
    label?: string;
    props?: Record<string, any>;
    extra?: {
        nodeProps?: Record<string, any>;
    };
} | null, options?: {
    defaultFalseValue?: unknown;
}): ResolvedAgreementConfig;
export declare function isAgreementChecked(value: unknown, config: ResolvedAgreementConfig): boolean;
