/**
 * 表单标签排布 — 对齐 TDesign Form.labelAlign（不接 TD Form 校验）。
 * @see https://tdesign.tencent.com/miniprogram/components/form
 *
 * Schema 既有 `FormItem.labelPosition`: top | left
 * 壳层扩展表单级：`labelAlign` left | right | top、`labelWidth`、`contentAlign`
 */

/** 对齐 TD Form `labelAlign` */
export type TdLabelAlign = 'left' | 'right' | 'top'

/** 对齐 TD Form `contentAlign` */
export type TdContentAlign = 'left' | 'right'

export interface FormUiLayoutTheme {
  /** 默认 top（移动端常见）；对齐 TD Form labelAlign */
  labelAlign?: TdLabelAlign
  /** 水平排布时标签宽度，默认 81px（TD Form labelWidth） */
  labelWidth?: number | string
  contentAlign?: TdContentAlign
}

export const FORM_UI_LAYOUT_KEY = 'formUiLayout'

export const FORM_LAYOUT_DEFAULTS: Required<FormUiLayoutTheme> = {
  labelAlign: 'left',
  labelWidth: '81px',
  contentAlign: 'left',
}

/** item.labelPosition 优先；否则用表单级 labelAlign */
export function resolveTdLabelAlign(
  itemLabelPosition?: 'top' | 'left' | null,
  theme?: FormUiLayoutTheme | null,
): TdLabelAlign {
  if (itemLabelPosition === 'top') return 'top'
  if (itemLabelPosition === 'left') {
    // item 声明左右排布时，表单级可再细分为 left/right
    return theme?.labelAlign === 'right' ? 'right' : 'left'
  }
  const a = theme?.labelAlign
  if (a === 'left' || a === 'right' || a === 'top') return a
  return FORM_LAYOUT_DEFAULTS.labelAlign
}

export function toInputLayout(align: TdLabelAlign): 'vertical' | 'horizontal' {
  return align === 'top' ? 'vertical' : 'horizontal'
}

/** TD Input `align`（内容对齐）；水平右标签时内容常右对齐 */
export function toInputContentAlign(
  labelAlign: TdLabelAlign,
  contentAlign?: TdContentAlign | null,
): 'left' | 'center' | 'right' {
  if (contentAlign === 'right') return 'right'
  if (contentAlign === 'left') return 'left'
  // TD Form 默认 labelAlign=right 时内容多在右侧
  if (labelAlign === 'right') return 'right'
  return 'left'
}

export function resolveLabelWidth(
  itemWidth?: number | string | null,
  theme?: FormUiLayoutTheme | null,
): string {
  const w = itemWidth ?? theme?.labelWidth ?? FORM_LAYOUT_DEFAULTS.labelWidth
  return typeof w === 'number' ? `${w}px` : String(w)
}

/** 兼容旧 FormRender.labelPosition → labelAlign */
export function labelPositionToAlign(
  position?: 'top' | 'left' | null,
): TdLabelAlign | undefined {
  if (position === 'top') return 'top'
  if (position === 'left') return 'left'
  return undefined
}
