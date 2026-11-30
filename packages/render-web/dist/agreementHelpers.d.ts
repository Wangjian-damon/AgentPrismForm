/**
 * React Web 协议辅助模块（与 form-render-ui agreement-config 对齐）。
 */
export interface WebAgreementDocItem {
    title: string;
    url?: string;
    content?: string;
}
export interface ResolvedWebAgreementConfig {
    hasCustomValues: boolean;
    trueValue: unknown;
    falseValue: unknown;
    displayLabel: string;
    agreements: WebAgreementDocItem[];
    hasAgreementLinks: boolean;
}
export declare function resolveWebAgreementConfig(item?: {
    key?: string;
    label?: string;
    props?: Record<string, any>;
    extra?: {
        nodeProps?: Record<string, any>;
    };
} | null): ResolvedWebAgreementConfig;
export declare function isWebAgreementChecked(value: unknown, config: ResolvedWebAgreementConfig): boolean;
