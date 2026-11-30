/**
 * React Web 端 Modern Render 扩展包皮肤令牌与长表单进度契约。
 * 与 packages/form-render-ui/src/contracts/modern-theme.ts 保持完全一致的 Token 语义，
 * 默认 skin='tdesign' 零破坏兼容既有 FormStudio 与 Playwright 回归。
 */
export type WebModernSkin = 'tdesign' | 'fin-minimal' | 'clean-outline' | 'bank-card';
export type WebFormMode = 'flat' | 'collapsible' | 'step';
export interface WebModernThemeOverride {
    brandColor?: string;
    brandSoft?: string;
    cardRadius?: string;
    showTrustBar?: boolean;
    density?: 'comfortable' | 'compact';
}
export interface WebModernSkinMeta {
    id: Exclude<WebModernSkin, 'tdesign'>;
    name: string;
    shortName: string;
    defaultLabelPosition: 'top' | 'left';
    showTrustBar?: boolean;
}
export declare const WEB_MODERN_SKIN_LIST: WebModernSkinMeta[];
export declare function resolveWebModernCssVars(skin?: WebModernSkin, override?: WebModernThemeOverride | null): Record<string, string>;
export declare function resolveWebShowTrustBar(skin?: WebModernSkin, override?: WebModernThemeOverride | null): boolean;
export declare function isWebFieldFilled(v: unknown): boolean;
export interface WebFormProgress {
    total: number;
    filled: number;
    percent: number;
    requiredTotal: number;
    requiredFilled: number;
    firstMissingRequiredKey: string | null;
}
export declare function computeWebFormProgress(groups: Array<{
    items?: Array<{
        key: string;
        visible?: boolean;
        required?: boolean;
        rules?: Array<{
            type?: string;
        }>;
    }>;
}>, fields: Record<string, {
    value?: unknown;
    visible?: boolean;
} | undefined>): WebFormProgress;
