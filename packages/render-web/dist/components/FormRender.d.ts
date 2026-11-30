import React from 'react';
import type { LabelPosition } from '@agentprismform/render';
import { type FormWebHostHandlers } from '../hostHandlers';
import { type FormTheme } from '../theme';
import { type WebFormMode, type WebModernSkin, type WebModernThemeOverride } from '../modernSkin';
import type { WebTelemetryHandler } from '../inputExperience';
import type { WebCustomControlsMap, WebRenderControlFn } from '../customControls';
import { type WebLocale } from '../i18n';
interface FormRenderProps {
    schema: {
        title?: string;
        description?: string;
        groups: any[];
    };
    fields?: Record<string, any>;
    onFieldChange?: (payload: {
        key: string;
        value: any;
        eventType?: string;
        extraFields?: Record<string, any>;
    }) => void;
    selectedKey?: string | null;
    onSelect?: (key: string) => void;
    footer?: React.ReactNode;
    formCore?: any;
    /** 宿主注入：uploadFile / sendVerifyCode；未注入不伪造成功调远程 API */
    hostHandlers?: FormWebHostHandlers | null;
    /** 表单主题（默认 tdesignMobileTheme，CSS 变量仅作用域于当前表单容器） */
    theme?: FormTheme;
    /** 表单顶层标题（优先级高于 schema.title） */
    title?: string;
    /** 表单级标签布局：left=横向（标签在左），top=竖向（标签在上）；优先级高于 theme.label.position */
    labelPosition?: LabelPosition;
    /** 对齐 TDesign Form.labelAlign（left | top） */
    labelAlign?: LabelPosition;
    /** 皮肤扩展包：默认 tdesign（完全向后兼容）；可选 fin-minimal / clean-outline / bank-card */
    skin?: WebModernSkin;
    /** 商户级主题覆盖（品牌主色 / 圆角 / 密度 / 信任背书条） */
    themeOverride?: WebModernThemeOverride | null;
    /** 长表单交互模式：flat（平铺，默认）/ collapsible（折叠分组）/ step（分步向导） */
    formMode?: WebFormMode;
    /** 是否在顶部展示长表单填写进度条与未填必填项定位按钮 */
    showProgressBar?: boolean;
    /** 只读审阅与敏感信息脱敏态（Review Mode，默认 false） */
    readOnly?: boolean;
    /** 零侵入转化埋点回调（field_focus / field_blur / field_change / field_error / step_change） */
    onTelemetry?: WebTelemetryHandler;
    /** 宿主自定义控件映射表：按 item.key → item.type → item.render 优先覆写或扩展新控件类型 */
    customControls?: WebCustomControlsMap;
    /** 可选 render-prop 钩子：返回非 undefined 节点时替换该字段控件，返回 undefined 时回退至 customControls/内置控件 */
    renderControl?: WebRenderControlFn;
    /** 界面语言：默认 zh-CN，可选 en-US */
    locale?: WebLocale;
}
/**
 * form-render-web 顶层渲染容器
 * 直接消费 FormSchema 中的 groups 数组，实时渲染可交互表单。
 * 主题 CSS 变量作用域收口在表单容器根节点，不污染宿主工作台。
 */
export default function FormRender({ schema, fields, onFieldChange, selectedKey, onSelect, footer, formCore, hostHandlers, theme, title, labelPosition, labelAlign, skin, themeOverride, formMode, showProgressBar, readOnly, onTelemetry, customControls, renderControl, locale, }: FormRenderProps): React.JSX.Element;
/**
 * useFormRender — 简易状态桥接
 * 返回 fields 对象和 onFieldChange，供使用者绑定到 FormRender。
 */
export declare function useFormRender(): {
    fields: Record<string, any>;
    onFieldChange: (payload: {
        key: string;
        value: any;
        eventType?: string;
    }) => void;
    setFieldState: (key: string, state: any) => void;
};
export {};
