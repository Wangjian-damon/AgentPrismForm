import type { FormItem } from '@agentprismform/core';
import type { AppearanceVariant } from './variant';
import type { ControlChangeDetail } from './change-event';
/**
 * 控件可见的字段运行时切片（不绑定 FormCore 内部结构）。
 */
export interface ControlFieldState {
    value?: unknown;
    errMsg?: string;
    warningMsg?: string;
    disabled?: boolean;
    visible?: boolean;
    showValue?: string;
    [key: string]: unknown;
}
/**
 * ControlView — 所有 lab 控件共享的入参契约。
 * 平台组件（miniapp / 未来 Vue）只消费此形状。
 */
export interface ControlViewProps {
    item: FormItem;
    field: ControlFieldState;
    variant: AppearanceVariant;
    streaming?: boolean;
}
/** 控件向外通知值变更的回调签名（平台层再转 emit / triggerEvent） */
export type ControlChangeHandler = (detail: ControlChangeDetail) => void;
export interface ControlViewHandlers {
    onChange: ControlChangeHandler;
}
