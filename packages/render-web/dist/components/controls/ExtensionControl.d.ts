import React from 'react';
interface ControlProps {
    item: any;
    field?: {
        value?: any;
        disabled?: boolean;
        showValue?: string;
    };
    onChange?: (value: any, eventType?: string) => void;
    formCore?: any;
}
/**
 * 宿主扩展与外跳任务控件 — 对齐护栏，禁止将 task / signature / custom 静默降级为 Input。
 * 识别 props.taskType / 已知任务 key 后渲染 TDesign Cell 外跳触发行，触发 controlJump / host.launchTask。
 */
export default function ExtensionControl({ item, field, onChange, formCore }: ControlProps): React.JSX.Element;
export {};
