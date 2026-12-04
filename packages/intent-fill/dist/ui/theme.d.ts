/**
 * 作用域化皮肤令牌系统（Scoped Theme Token System · 零 DOM / 零 node:* 依赖）：
 * - 直接兼容 form-agent 的 ThemeConfigJson（skin / override.brandColor / override.cardRadius / override.density / submitText）；
 * - 所有令牌仅作用于当前挂载宿主 `.apf-cip-host` 的局部 CSS 变量，允许同一页面同时挂载多套不同皮肤（如银行深蓝 + 极简对话 + 暗黑极客）且零样式污染。
 */
export type IntakeSkinId = 'warm-paper' | 'bank-navy' | 'clean-outline' | 'tdesign' | 'fin-minimal' | 'dark-obsidian';
export type IntakeDensity = 'comfortable' | 'compact';
export interface IntakeThemeTokens {
    bg: string;
    surface: string;
    surfaceSoft: string;
    paper: string;
    ink: string;
    ink2: string;
    muted: string;
    muted2: string;
    line: string;
    lineStrong: string;
    primary: string;
    primaryInk: string;
    accent: string;
    accentSoft: string;
    greenInk: string;
    greenBg: string;
    greenLine: string;
    seal: string;
    radiusLg: string;
    radiusMd: string;
    radiusSm: string;
    fontSans: string;
    fontSerif: string;
}
export interface IntakeThemeConfig {
    skin?: IntakeSkinId;
    density?: IntakeDensity;
    /** 主按钮 / 选中态 / 进度条品牌主色（快捷覆写） */
    primaryColor?: string;
    /** 品牌主色上的前景色（默认自动按亮度匹配白/深色，亦可手动指定） */
    primaryInkColor?: string;
    /** 辅助强调色（推演高亮 / 链接） */
    accentColor?: string;
    /** 画布背景色 */
    bgColor?: string;
    /** 卡片表面色 */
    surfaceColor?: string;
    /** 言笺纸面底色 */
    paperColor?: string;
    /** 印章落款色 */
    sealColor?: string;
    /** 大卡片圆角，如 '16px' 或 16 */
    cardRadius?: string | number;
    /** 正文字体族 */
    fontSans?: string;
    /** 言笺衬线字体族 */
    fontSerif?: string;
    /** 任意精细令牌覆盖 */
    tokens?: Partial<IntakeThemeTokens>;
    /** 任意额外自定义 CSS 变量，如 { '--my-brand': '#0052d9' } */
    customCssVars?: Record<string, string>;
}
/** 兼容 form-agent 生成的 ThemeConfigJson 结构 */
export interface ThemeConfigJsonLike {
    version?: string;
    skin?: string;
    override?: {
        brandColor?: string;
        cardRadius?: string | number;
        density?: string;
        showTrustBar?: boolean;
    };
    formMode?: string;
    showProgressBar?: boolean;
    submitText?: string;
    density?: string;
}
export interface ResolvedIntakeTheme {
    skin: IntakeSkinId;
    isDark: boolean;
    density: IntakeDensity;
    tokens: IntakeThemeTokens;
    cssVars: Record<string, string>;
    submitTextOverride?: string;
}
export declare const BUILT_IN_SKIN_PRESETS: Record<IntakeSkinId, {
    id: IntakeSkinId;
    name: string;
    description: string;
    isDark: boolean;
    tokens: IntakeThemeTokens;
}>;
export declare function resolveIntakeTheme(input?: IntakeThemeConfig | ThemeConfigJsonLike | null): ResolvedIntakeTheme;
/** 生成用于内联 style 或 DOM 元素注入的 CSS 变量键值对 */
export declare function applyThemeVarsToElement(el: {
    style?: {
        setProperty: (k: string, v: string) => void;
    };
} | null, theme: ResolvedIntakeTheme): void;
