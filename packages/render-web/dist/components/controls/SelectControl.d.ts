import React from 'react';
interface ControlProps {
    item: any;
    field?: {
        value?: any;
        disabled?: boolean;
        options?: any[];
    };
    onChange?: (value: any, eventType?: string) => void;
}
/**
 * 单选/多选控件 — TDesign Cell + 底部 Picker 弹出层
 */
export default function SelectControl({ item, field, onChange }: ControlProps): React.JSX.Element;
export {};
