/**
 * 表单标签排布 — 对齐 TDesign Form.labelAlign（不接 TD Form 校验）。
 * @see https://tdesign.tencent.com/miniprogram/components/form
 *
 * Schema 既有 `FormItem.labelPosition`: top | left
 * 壳层扩展表单级：`labelAlign` left | right | top、`labelWidth`、`contentAlign`
 */
/** 对齐 TD Form `labelAlign` */
export type TdLabelAlign = 'left' | 'right' | 'top';
/** 对齐 TD Form `contentAlign` */
export type TdContentAlign = 'left' | 'right';
export interface FormUiLayoutTheme {
    /** 默认 top（移动端常见）；对齐 TD Form labelAlign */
    labelAlign?: TdLabelAlign;
    /** 水平排布时标签宽度，默认 81px（TD Form labelWidth） */
    labelWidth?: number | string;
    contentAlign?: TdContentAlign;
}
export declare const FORM_UI_LAYOUT_KEY = "formUiLayout";
export declare const FORM_LAYOUT_DEFAULTS: Required<FormUiLayoutTheme>;
/** item.labelPosition 优先；否则用表单级 labelAlign */
export declare function resolveTdLabelAlign(itemLabelPosition?: 'top' | 'left' | null, theme?: FormUiLayoutTheme | null): TdLabelAlign;
export declare function toInputLayout(align: TdLabelAlign): 'vertical' | 'horizontal';
/** TD Input `align`（内容对齐）；水平右标签时内容常右对齐 */
export declare function toInputContentAlign(labelAlign: TdLabelAlign, contentAlign?: TdContentAlign | null): 'left' | 'center' | 'right';
export declare function resolveLabelWidth(itemWidth?: number | string | null, theme?: FormUiLayoutTheme | null): string;
/** 兼容旧 FormRender.labelPosition → labelAlign */
export declare function labelPositionToAlign(position?: 'top' | 'left' | null): TdLabelAlign | undefined;
