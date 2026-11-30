import React from 'react';
interface ControlProps {
    item: any;
    field?: {
        value?: any;
        disabled?: boolean;
        showValue?: string;
    };
    onChange?: (value: any, eventType?: string) => void;
}
/**
 * 级联选择控件 — TDesign Cell + 底部 Cascader 弹出层
 */
export default function CascaderControl({ item, field, onChange }: ControlProps): React.JSX.Element;
export {};
