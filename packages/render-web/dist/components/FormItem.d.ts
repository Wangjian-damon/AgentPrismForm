import React from 'react';
import { type LabelPosition } from '@agentprismform/render';
import { type WebCustomControlsMap, type WebRenderControlFn } from '../customControls';
import { type WebTelemetryHandler } from '../inputExperience';
interface FormItemProps {
    /** 当前字段的配置 */
    item: any;
    /** 当前字段的运行时状态 */
    field?: {
        value?: any;
        showValue?: string;
        disabled?: boolean;
        visible?: boolean;
        required?: boolean;
        errMsg?: string;
        warningMsg?: string;
    };
    /** 值变更回调 */
    onFieldChange?: (payload: {
        key: string;
        value: any;
        eventType?: string;
        extraFields?: Record<string, any>;
    }) => void;
    /** 是否最后一项（控制底部边框） */
    isLast?: boolean;
    /** 是否选中态（编辑器中高亮用） */
    selected?: boolean;
    /** 点击选中回调 */
    onSelect?: (key: string) => void;
    /** Theme-level label position fallback when item.labelPosition is unset */
    themeLabelPosition?: LabelPosition;
    formCore?: any;
    /** 只读审阅与脱敏态（Review Mode） */
    readOnly?: boolean;
    /** 零侵入转化埋点回调 */
    onTelemetry?: WebTelemetryHandler;
    /** 宿主自定义控件映射表 */
    customControls?: WebCustomControlsMap;
    /** 可选 render-prop 钩子 */
    renderControl?: WebRenderControlFn;
}
export default function FormItem({ item, field, onFieldChange, isLast, selected, onSelect, themeLabelPosition, formCore, readOnly, onTelemetry, customControls, renderControl, }: FormItemProps): React.JSX.Element;
export {};
