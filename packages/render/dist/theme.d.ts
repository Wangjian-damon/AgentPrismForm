export interface FormTheme {
    /** 表单容器 */
    container: {
        maxWidth: number;
        background: string;
    };
    /** 分组卡片 */
    group: {
        marginY: number;
        marginX: number;
        radius: number;
        title: {
            fontSize: number;
            color: string;
        };
    };
    /** 标签 */
    label: {
        position: 'top' | 'left';
        width: number;
        fontSize: number;
        color: string;
        requiredColor: string;
    };
    /** 控件 */
    control: {
        height: number;
        radius: number;
        borderColor: string;
        fontSize: number;
        color: string;
        placeholderColor: string;
        disabledBg: string;
        disabledColor: string;
    };
    /** 间距 */
    spacing: {
        itemGap: number;
        itemPaddingY: number;
        itemPaddingX: number;
        itemMinHeight: number;
    };
    /** 颜色 */
    colors: {
        primary: string;
        error: string;
        errorBg: string;
        success: string;
        containerBg: string;
        cardBg: string;
        divider: string;
        icon: string;
    };
}
export declare const defaultFormTheme: FormTheme;
/** TDesign Mobile 预设主题（对齐 TDesign 移动端令牌） */
export declare const tdesignMobileTheme: FormTheme;
export declare const bankRedTheme: FormTheme;
export declare const govDarkTheme: FormTheme;
export interface ThemeCssVars {
    '--fs-container-max-width': string;
    '--fs-container-bg': string;
    '--fs-group-margin-y': string;
    '--fs-group-margin-x': string;
    '--fs-group-radius': string;
    '--fs-group-title-font-size': string;
    '--fs-group-title-color': string;
    '--fs-label-position': string;
    '--fs-label-width': string;
    '--fs-label-font-size': string;
    '--fs-label-color': string;
    '--fs-label-required-color': string;
    '--fs-control-height': string;
    '--fs-control-radius': string;
    '--fs-control-border-color': string;
    '--fs-control-font-size': string;
    '--fs-control-color': string;
    '--fs-control-placeholder-color': string;
    '--fs-control-disabled-bg': string;
    '--fs-control-disabled-color': string;
    '--fs-spacing-item-gap': string;
    '--fs-spacing-item-padding-y': string;
    '--fs-spacing-item-padding-x': string;
    '--fs-spacing-item-min-height': string;
    '--fs-color-primary': string;
    '--fs-color-error': string;
    '--fs-color-error-bg': string;
    '--fs-color-success': string;
    '--fs-color-container-bg': string;
    '--fs-color-card-bg': string;
    '--fs-color-divider': string;
    '--fs-color-icon': string;
    '--td-brand-color': string;
    '--td-brand-color-light': string;
    '--td-brand-color-active': string;
    '--td-brand-color-disabled': string;
    '--td-error-color': string;
    '--td-warning-color': string;
    '--td-success-color': string;
    '--td-text-color-primary': string;
    '--td-text-color-secondary': string;
    '--td-text-color-placeholder': string;
    '--td-text-color-disabled': string;
    '--td-bg-color-page': string;
    '--td-bg-color-container': string;
    '--td-component-stroke': string;
    '--td-font-size-body-large': string;
    '--td-font-size-body-small': string;
    '--td-radius-default': string;
    '--td-radius-large': string;
}
/** 将 FormTheme 展平为 CSS 变量键值对（px 单位自动补全），同时桥接 --td-* 令牌 */
export declare function themeToCssVars(theme: FormTheme): ThemeCssVars;
