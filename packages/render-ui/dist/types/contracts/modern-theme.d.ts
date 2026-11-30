/**
 * 跨端共享的 Modern Render 主题令牌与长表单进度契约（零框架依赖，供 Vue / React / 小程序共用）。
 */
export type ModernShellSkin = 'fin-minimal' | 'clean-outline' | 'bank-card';
export interface ModernThemeOverride {
    /** 覆盖品牌主色（例如合作银行主色 #C41E3A / #0B3D91 / #059669） */
    brandColor?: string;
    /** 覆盖品牌浅底色（省略时自动按 brandColor 生成透明浅底） */
    brandSoft?: string;
    /** 覆盖卡片圆角（如 '12px' | '16px' | '20px'） */
    cardRadius?: string;
    /** 强制显隐银行级加密信任背书条 */
    showTrustBar?: boolean;
    /** 布局密度：comfortable（舒适）| compact（紧凑，适合 B 端尽调长表） */
    density?: 'comfortable' | 'compact';
}
export interface ModernSkinDefinition {
    id: ModernShellSkin;
    name: string;
    shortName: string;
    tagline: string;
    inspiration: string;
    defaultLabelAlign: 'top' | 'left';
    showTrustBar?: boolean;
    vars: Record<string, string>;
}
export interface BrandThemePreset {
    id: string;
    label: string;
    brandColor: string;
    brandSoft: string;
}
export declare const BRAND_THEME_PRESETS: BrandThemePreset[];
export declare const MODERN_SKINS: Record<ModernShellSkin, ModernSkinDefinition>;
export declare const MODERN_SKIN_LIST: ModernSkinDefinition[];
/** 合并皮肤基础令牌与商户级动态覆盖令牌（Theme Config JSON） */
export declare function resolveModernThemeVars(skin: ModernShellSkin, override?: ModernThemeOverride | null): Record<string, string>;
export declare function resolveShowTrustBar(skin: ModernShellSkin, override?: ModernThemeOverride | null): boolean;
export declare function isFieldFilledValue(v: unknown): boolean;
export interface GroupProgressSummary {
    groupKey: string;
    title: string;
    total: number;
    filled: number;
    requiredTotal: number;
    requiredFilled: number;
    missingRequiredKeys: string[];
}
export interface FormProgressSummary {
    total: number;
    filled: number;
    percent: number;
    requiredTotal: number;
    requiredFilled: number;
    missingRequiredKeys: string[];
    firstMissingRequiredKey: string | null;
    groups: GroupProgressSummary[];
}
/** 计算长表单整体与各分组填写进度 + 未填必填项定位列表（兼容静态 required 与运行时动态 field.required） */
export declare function computeFormProgress(groups: Array<{
    key: string;
    title?: string;
    items: Array<{
        key: string;
        required?: boolean;
        rules?: Array<{
            type?: string;
        }>;
    }>;
}>, fields: Record<string, {
    value?: unknown;
    visible?: boolean;
    required?: boolean;
} | undefined>): FormProgressSummary;
/** 金额/收入类数字预览（千分位 + 轻量万元换算，提升金融填报准确度） */
export declare function formatFintechNumberPreview(raw: unknown, label?: string): string;
